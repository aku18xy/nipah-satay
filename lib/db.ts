import { neon } from '@neondatabase/serverless';
import { 
  INITIAL_ORDERS, 
  INITIAL_MEAT_INTAKE, 
  INITIAL_SKEWER_LOGS, 
  INITIAL_STORAGE, 
  INITIAL_MENU_ITEMS, 
  INITIAL_CATEGORIES,
  INITIAL_STATIONS,
  INITIAL_SHIFTS
} from '@/lib/data';
import { 
  Order, 
  MeatIntakeRecord, 
  SkeweringWorkerLog, 
  ColdStorageInventory, 
  MenuItem, 
  MenuCategory,
  KitchenStation,
  PosShift
} from '@/lib/types';

// Detect Neon Postgres connection string from any possible Vercel env variable name
export function getConnectionString(): string | null {
  const url =
    process.env.NIPAH_DATABASE_URL ||
    process.env.NIPAH_POSTGRES_URL ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.NIPAH_DATABASE_URL_UNPOOLED;

  if (!url || url.includes('[SENSITIVE]') || url === 'undefined') {
    return null;
  }
  return url;
}

export function isDbConnected(): boolean {
  return getConnectionString() !== null;
}

export function getSql() {
  const connString = getConnectionString();
  if (!connString) return null;
  return neon(connString);
}

// In-memory fallback stores when running in local development without pulled secrets
let memoryOrders: Order[] = [...INITIAL_ORDERS];
let memoryMeatIntake: MeatIntakeRecord[] = [...INITIAL_MEAT_INTAKE];
let memorySkewerLogs: SkeweringWorkerLog[] = [...INITIAL_SKEWER_LOGS];
let memoryStorage: ColdStorageInventory = { ...INITIAL_STORAGE };
let memoryMenuItems: MenuItem[] = [...INITIAL_MENU_ITEMS];
let memoryCategories: MenuCategory[] = [...INITIAL_CATEGORIES];
let memoryStations: KitchenStation[] = [...INITIAL_STATIONS];
let memoryShifts: PosShift[] = [...INITIAL_SHIFTS];

let dbInitDone = false;
let dbInitPromise: Promise<{ success: boolean; mode: string; message?: string; error?: string }> | null = null;

// Initialize Database Schema if not exists (cached once per server instance)
export async function initDatabase() {
  if (dbInitDone) {
    return { success: true, mode: 'neon', message: 'Neon Postgres ready (cached)' };
  }

  const sql = getSql();
  if (!sql) {
    return { success: true, mode: 'memory', message: 'Running in in-memory fallback mode' };
  }

  if (dbInitPromise) {
    return dbInitPromise;
  }

  dbInitPromise = (async () => {
    try {
    // 1. Create orders table
    await sql`
      CREATE TABLE IF NOT EXISTS orders (
        id VARCHAR(64) PRIMARY KEY,
        order_number VARCHAR(32) NOT NULL,
        type VARCHAR(32) NOT NULL,
        table_number VARCHAR(32),
        customer_name VARCHAR(128),
        customer_phone VARCHAR(64),
        items JSONB NOT NULL,
        status VARCHAR(32) NOT NULL,
        station_status JSONB NOT NULL,
        payment_method VARCHAR(32) NOT NULL,
        is_paid BOOLEAN NOT NULL DEFAULT true,
        subtotal NUMERIC(10, 2) NOT NULL,
        discount NUMERIC(10, 2) NOT NULL DEFAULT 0,
        total NUMERIC(10, 2) NOT NULL,
        created_at TEXT NOT NULL,
        completed_at TEXT
      );
    `;

    // Ensure created_at / completed_at can accept flexible string formats
    await sql`ALTER TABLE orders ALTER COLUMN created_at TYPE TEXT;`.catch(() => {});
    await sql`ALTER TABLE orders ALTER COLUMN completed_at TYPE TEXT;`.catch(() => {});

    // 2. Create meat_intake table
    await sql`
      CREATE TABLE IF NOT EXISTS meat_intake (
        id VARCHAR(64) PRIMARY KEY,
        date VARCHAR(32) NOT NULL,
        supplier VARCHAR(128) NOT NULL,
        meat_type VARCHAR(64) NOT NULL,
        gross_weight_kg NUMERIC(10, 2) NOT NULL,
        trim_loss_kg NUMERIC(10, 2) NOT NULL,
        net_weight_kg NUMERIC(10, 2) NOT NULL,
        yield_percent NUMERIC(6, 2) NOT NULL,
        target_sticks_expected INTEGER NOT NULL,
        cost_per_kg NUMERIC(10, 2) NOT NULL,
        total_cost NUMERIC(10, 2) NOT NULL,
        marinade_batch_code VARCHAR(64) NOT NULL,
        status VARCHAR(32) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;

    // 3. Create worker_skewer_logs table
    await sql`
      CREATE TABLE IF NOT EXISTS worker_skewer_logs (
        id VARCHAR(64) PRIMARY KEY,
        worker_name VARCHAR(128) NOT NULL,
        date VARCHAR(32) NOT NULL,
        shift VARCHAR(32) NOT NULL,
        meat_type VARCHAR(64) NOT NULL,
        sticks_completed INTEGER NOT NULL,
        rate_per_stick NUMERIC(10, 2) NOT NULL,
        total_earnings NUMERIC(10, 2) NOT NULL,
        quality_check VARCHAR(32) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;

    // 4. Create chiller_inventory table
    await sql`
      CREATE TABLE IF NOT EXISTS chiller_inventory (
        id VARCHAR(32) PRIMARY KEY DEFAULT 'current',
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;

    // 5. Create menu_categories table
    await sql`
      CREATE TABLE IF NOT EXISTS menu_categories (
        id VARCHAR(64) PRIMARY KEY,
        label VARCHAR(128) NOT NULL,
        icon VARCHAR(32) NOT NULL,
        subcategories JSONB,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;

    // 6. Create menu_items table
    await sql`
      CREATE TABLE IF NOT EXISTS menu_items (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(128) NOT NULL,
        category VARCHAR(64) NOT NULL,
        price NUMERIC(10, 2) NOT NULL,
        unit VARCHAR(32) NOT NULL DEFAULT 'hidangan',
        min_order INTEGER DEFAULT 1,
        image TEXT,
        description TEXT,
        station VARCHAR(32) NOT NULL DEFAULT 'wok',
        available BOOLEAN NOT NULL DEFAULT true,
        cost_estimate NUMERIC(10, 2) DEFAULT 0,
        variations JSONB,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;
    await sql`ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS variations JSONB;`.catch(() => {});

    // 7. Create kitchen_stations table
    await sql`
      CREATE TABLE IF NOT EXISTS kitchen_stations (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(128) NOT NULL,
        label VARCHAR(128) NOT NULL,
        icon VARCHAR(32) NOT NULL,
        description TEXT,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;

    // Seed initial stations if empty
    try {
      const existingStations = await sql`SELECT count(*) FROM kitchen_stations;`;
      if (Number(existingStations[0].count) === 0) {
        for (const st of INITIAL_STATIONS) {
          await sql`
            INSERT INTO kitchen_stations (id, name, label, icon, description, sort_order)
            VALUES (${st.id}, ${st.name}, ${st.label}, ${st.icon}, ${st.description || ''}, ${st.sortOrder || 0})
            ON CONFLICT (id) DO NOTHING;
          `;
        }
      }
    } catch (e) {
      // ignore
    }

    // Seed initial orders if empty
    const existingOrders = await sql`SELECT count(*) FROM orders;`;
    if (Number(existingOrders[0].count) === 0) {
      for (const ord of INITIAL_ORDERS) {
        await sql`
          INSERT INTO orders (
            id, order_number, type, table_number, customer_name, customer_phone,
            items, status, station_status, payment_method, is_paid,
            subtotal, discount, total, created_at, completed_at
          ) VALUES (
            ${ord.id}, ${ord.orderNumber}, ${ord.type}, ${ord.tableNumber || null},
            ${ord.customerName || null}, ${ord.customerPhone || null},
            ${JSON.stringify(ord.items)}, ${ord.status},
            ${JSON.stringify(ord.stationStatus)}, ${ord.paymentMethod},
            ${ord.isPaid}, ${ord.subtotal}, ${ord.discount}, ${ord.total},
            ${ord.createdAt}, ${ord.completedAt || null}
          );
        `;
      }
    }

    // Seed storage if empty
    const existingStorage = await sql`SELECT count(*) FROM chiller_inventory WHERE id = 'current';`;
    if (Number(existingStorage[0].count) === 0) {
      await sql`
        INSERT INTO chiller_inventory (id, data, updated_at)
        VALUES ('current', ${JSON.stringify(INITIAL_STORAGE)}, NOW())
        ON CONFLICT (id) DO NOTHING;
      `;
    }

    // Seed meat intake if empty
    const existingIntake = await sql`SELECT count(*) FROM meat_intake;`;
    if (Number(existingIntake[0].count) === 0) {
      for (const item of INITIAL_MEAT_INTAKE) {
        await sql`
          INSERT INTO meat_intake (
            id, date, supplier, meat_type, gross_weight_kg, trim_loss_kg,
            net_weight_kg, yield_percent, target_sticks_expected, cost_per_kg,
            total_cost, marinade_batch_code, status
          ) VALUES (
            ${item.id}, ${item.date}, ${item.supplier}, ${item.meatType},
            ${item.grossWeightKg}, ${item.trimLossKg}, ${item.netWeightKg},
            ${item.yieldPercent}, ${item.targetSticksExpected}, ${item.costPerKg},
            ${item.totalCost}, ${item.marinadeBatchCode}, ${item.status}
          );
        `;
      }
    }

    // Seed skewer logs if empty
    const existingLogs = await sql`SELECT count(*) FROM worker_skewer_logs;`;
    if (Number(existingLogs[0].count) === 0) {
      for (const log of INITIAL_SKEWER_LOGS) {
        await sql`
          INSERT INTO worker_skewer_logs (
            id, worker_name, date, shift, meat_type, sticks_completed,
            rate_per_stick, total_earnings, quality_check
          ) VALUES (
            ${log.id}, ${log.workerName}, ${log.date}, ${log.shift},
            ${log.meatType}, ${log.sticksCompleted}, ${log.ratePerStick},
            ${log.totalEarnings}, ${log.qualityCheck}
          );
        `;
      }
    }

    // Seed menu categories if empty
    const existingCategories = await sql`SELECT count(*) FROM menu_categories;`;
    if (Number(existingCategories[0].count) === 0) {
      for (const cat of INITIAL_CATEGORIES) {
        await sql`
          INSERT INTO menu_categories (
            id, label, icon, subcategories, sort_order
          ) VALUES (
            ${cat.id}, ${cat.label}, ${cat.icon}, ${cat.subcategories ? JSON.stringify(cat.subcategories) : null}, ${cat.sortOrder ?? 0}
          );
        `;
      }
    }

    // Seed menu items if empty
    const existingMenuItems = await sql`SELECT count(*) FROM menu_items;`;
    if (Number(existingMenuItems[0].count) === 0) {
      for (const item of INITIAL_MENU_ITEMS) {
        await sql`
          INSERT INTO menu_items (
            id, name, category, price, unit, min_order, image, description,
            station, available, cost_estimate
          ) VALUES (
            ${item.id}, ${item.name}, ${item.category}, ${item.price},
            ${item.unit}, ${item.minOrder || 1}, ${item.image || null},
            ${item.description || ''}, ${item.station || 'wok'},
            ${item.available}, ${item.costEstimate || 0}
          );
        `;
      }
    }

    // 8. Create pos_shifts table
    await sql`
      CREATE TABLE IF NOT EXISTS pos_shifts (
        id VARCHAR(64) PRIMARY KEY,
        cashier_name VARCHAR(128) NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT,
        starting_float NUMERIC(10, 2) NOT NULL DEFAULT 0,
        status VARCHAR(32) NOT NULL DEFAULT 'open',
        expected_cash NUMERIC(10, 2),
        actual_cash NUMERIC(10, 2),
        cash_difference NUMERIC(10, 2),
        cash_sales NUMERIC(10, 2) DEFAULT 0,
        qr_sales NUMERIC(10, 2) DEFAULT 0,
        card_sales NUMERIC(10, 2) DEFAULT 0,
        total_sales NUMERIC(10, 2) DEFAULT 0,
        total_orders INTEGER DEFAULT 0,
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        closed_at TIMESTAMPTZ
      );
    `;

    // Seed pos_shifts if empty
    try {
      const existingShifts = await sql`SELECT count(*) FROM pos_shifts;`;
      if (Number(existingShifts[0].count) === 0) {
        for (const sh of INITIAL_SHIFTS) {
          await sql`
            INSERT INTO pos_shifts (
              id, cashier_name, start_time, end_time, starting_float, status,
              expected_cash, actual_cash, cash_difference, cash_sales, qr_sales,
              card_sales, total_sales, total_orders, notes, created_at, closed_at
            ) VALUES (
              ${sh.id}, ${sh.cashierName}, ${sh.startTime}, ${sh.endTime || null},
              ${sh.startingFloat}, ${sh.status}, ${sh.expectedCash || null},
              ${sh.actualCash || null}, ${sh.cashDifference || null},
              ${sh.cashSales || 0}, ${sh.qrSales || 0}, ${sh.cardSales || 0},
              ${sh.totalSales || 0}, ${sh.totalOrders || 0}, ${sh.notes || null},
              ${sh.createdAt}, ${sh.closedAt || null}
            ) ON CONFLICT (id) DO NOTHING;
          `;
        }
      }
    } catch (e) {
      // ignore
    }

      dbInitDone = true;
      return { success: true, mode: 'neon', message: 'Neon Postgres tables and seed initialized' };
    } catch (error: any) {
      dbInitPromise = null;
      console.error('Error initializing Neon DB:', error);
      return { success: false, mode: 'neon_error', error: error.message };
    }
  })();

  return dbInitPromise;
}

// ----------------- ORDERS SERVICE -----------------
export async function getDbOrders(): Promise<Order[]> {
  const sql = getSql();
  if (!sql) return memoryOrders;

  try {
    await initDatabase();
    const rows = await sql`
      SELECT 
        id, order_number as "orderNumber", type, table_number as "tableNumber",
        customer_name as "customerName", customer_phone as "customerPhone",
        items, status, station_status as "stationStatus",
        payment_method as "paymentMethod", is_paid as "isPaid",
        subtotal::float, discount::float, total::float,
        created_at as "createdAt", completed_at as "completedAt"
      FROM orders
      ORDER BY created_at DESC;
    `;

    return rows.map((r: any) => ({
      id: r.id,
      orderNumber: r.orderNumber,
      type: r.type,
      tableNumber: r.tableNumber || undefined,
      customerName: r.customerName || undefined,
      customerPhone: r.customerPhone || undefined,
      items: typeof r.items === 'string' ? JSON.parse(r.items) : r.items,
      status: r.status,
      stationStatus: typeof r.stationStatus === 'string' ? JSON.parse(r.stationStatus) : r.stationStatus,
      paymentMethod: r.paymentMethod,
      isPaid: Boolean(r.isPaid),
      subtotal: Number(r.subtotal),
      discount: Number(r.discount),
      total: Number(r.total),
      createdAt: typeof r.createdAt === 'object' ? r.createdAt.toISOString() : String(r.createdAt),
      completedAt: r.completedAt ? (typeof r.completedAt === 'object' ? r.completedAt.toISOString() : String(r.completedAt)) : undefined,
    }));
  } catch (err) {
    console.warn('Failed to query Neon orders, falling back to memory:', err);
    return memoryOrders;
  }
}

export async function createDbOrder(order: Order): Promise<Order> {
  const sql = getSql();
  if (!sql) {
    memoryOrders = [order, ...memoryOrders];
    return order;
  }

  try {
    await initDatabase();
    await sql`
      INSERT INTO orders (
        id, order_number, type, table_number, customer_name, customer_phone,
        items, status, station_status, payment_method, is_paid,
        subtotal, discount, total, created_at
      ) VALUES (
        ${order.id}, ${order.orderNumber}, ${order.type}, ${order.tableNumber || null},
        ${order.customerName || null}, ${order.customerPhone || null},
        ${JSON.stringify(order.items)}, ${order.status},
        ${JSON.stringify(order.stationStatus)}, ${order.paymentMethod},
        ${order.isPaid}, ${order.subtotal}, ${order.discount}, ${order.total},
        ${order.createdAt}
      );
    `;
    memoryOrders = [order, ...memoryOrders];
    return order;
  } catch (err) {
    console.warn('Failed to insert order to Neon, saving to memory fallback:', err);
    memoryOrders = [order, ...memoryOrders];
    return order;
  }
}

export async function updateDbOrderStatus(
  orderId: string, 
  status: Order['status'], 
  stationStatus?: Order['stationStatus']
): Promise<boolean> {
  return updateDbOrderDetails(orderId, { status, stationStatus });
}

export async function updateDbOrderDetails(
  orderId: string,
  updates: Partial<Order>
): Promise<boolean> {
  const sql = getSql();

  // Always keep in-memory fallback updated
  memoryOrders = memoryOrders.map((o) => {
    if (o.id !== orderId) return o;
    return {
      ...o,
      ...updates,
      ...(updates.isPaid ? { isPaid: true, completedAt: new Date().toISOString() } : {}),
    };
  });

  if (!sql) return true;

  try {
    await initDatabase();
    const completedAt = updates.isPaid || updates.status === 'completed' ? new Date().toISOString() : null;
    const statusVal = updates.status ?? null;
    const isPaidVal = updates.isPaid !== undefined ? updates.isPaid : null;
    const paymentMethodVal = updates.paymentMethod ?? null;
    const subtotalVal = updates.subtotal !== undefined ? updates.subtotal : null;
    const totalVal = updates.total !== undefined ? updates.total : null;
    const itemsJson = updates.items !== undefined ? JSON.stringify(updates.items) : null;
    const stationStatusJson = updates.stationStatus !== undefined ? JSON.stringify(updates.stationStatus) : null;

    await sql`
      UPDATE orders
      SET 
        status = COALESCE(${statusVal}, status),
        is_paid = COALESCE(${isPaidVal}, is_paid),
        payment_method = COALESCE(${paymentMethodVal}, payment_method),
        subtotal = COALESCE(${subtotalVal}, subtotal),
        total = COALESCE(${totalVal}, total),
        items = COALESCE(${itemsJson}::jsonb, items),
        station_status = COALESCE(${stationStatusJson}::jsonb, station_status),
        completed_at = COALESCE(${completedAt}, completed_at)
      WHERE id = ${orderId};
    `;
    return true;
  } catch (err) {
    console.error('Failed to update order details in Neon:', err);
    throw err;
  }
}

// ----------------- PRODUCTION SERVICE -----------------
export async function getDbProductionData() {
  const sql = getSql();
  if (!sql) {
    return {
      intakeRecords: memoryMeatIntake,
      skewerLogs: memorySkewerLogs,
      storage: memoryStorage,
    };
  }

  try {
    await initDatabase();
    const intakes = await sql`
      SELECT 
        id, date, supplier, meat_type as "meatType",
        gross_weight_kg::float as "grossWeightKg",
        trim_loss_kg::float as "trimLossKg",
        net_weight_kg::float as "netWeightKg",
        yield_percent::float as "yieldPercent",
        target_sticks_expected as "targetSticksExpected",
        cost_per_kg::float as "costPerKg",
        total_cost::float as "totalCost",
        marinade_batch_code as "marinadeBatchCode",
        status
      FROM meat_intake
      ORDER BY created_at DESC;
    `;

    const logs = await sql`
      SELECT 
        id, worker_name as "workerName", date, shift,
        meat_type as "meatType", sticks_completed as "sticksCompleted",
        rate_per_stick::float as "ratePerStick",
        total_earnings::float as "totalEarnings",
        quality_check as "qualityCheck"
      FROM worker_skewer_logs
      ORDER BY created_at DESC;
    `;

    const storageRow = await sql`
      SELECT data FROM chiller_inventory WHERE id = 'current';
    `;
    const storageData = storageRow.length > 0
      ? (typeof storageRow[0].data === 'string' ? JSON.parse(storageRow[0].data) : storageRow[0].data)
      : memoryStorage;

    return {
      intakeRecords: intakes as MeatIntakeRecord[],
      skewerLogs: logs as SkeweringWorkerLog[],
      storage: storageData as ColdStorageInventory,
    };
  } catch (err) {
    console.warn('Failed to query production data from Neon:', err);
    return {
      intakeRecords: memoryMeatIntake,
      skewerLogs: memorySkewerLogs,
      storage: memoryStorage,
    };
  }
}

export async function addDbMeatIntake(record: MeatIntakeRecord) {
  const sql = getSql();
  if (!sql) {
    memoryMeatIntake = [record, ...memoryMeatIntake];
    return record;
  }

  try {
    await sql`
      INSERT INTO meat_intake (
        id, date, supplier, meat_type, gross_weight_kg, trim_loss_kg,
        net_weight_kg, yield_percent, target_sticks_expected, cost_per_kg,
        total_cost, marinade_batch_code, status
      ) VALUES (
        ${record.id}, ${record.date}, ${record.supplier}, ${record.meatType},
        ${record.grossWeightKg}, ${record.trimLossKg}, ${record.netWeightKg},
        ${record.yieldPercent}, ${record.targetSticksExpected}, ${record.costPerKg},
        ${record.totalCost}, ${record.marinadeBatchCode}, ${record.status}
      );
    `;
    memoryMeatIntake = [record, ...memoryMeatIntake];
    return record;
  } catch (err) {
    memoryMeatIntake = [record, ...memoryMeatIntake];
    return record;
  }
}

export async function addDbSkewerLog(log: SkeweringWorkerLog) {
  const sql = getSql();
  if (!sql) {
    memorySkewerLogs = [log, ...memorySkewerLogs];
    return log;
  }

  try {
    await sql`
      INSERT INTO worker_skewer_logs (
        id, worker_name, date, shift, meat_type, sticks_completed,
        rate_per_stick, total_earnings, quality_check
      ) VALUES (
        ${log.id}, ${log.workerName}, ${log.date}, ${log.shift},
        ${log.meatType}, ${log.sticksCompleted}, ${log.ratePerStick},
        ${log.totalEarnings}, ${log.qualityCheck}
      );
    `;
    memorySkewerLogs = [log, ...memorySkewerLogs];
    return log;
  } catch (err) {
    memorySkewerLogs = [log, ...memorySkewerLogs];
    return log;
  }
}

export async function updateDbStorage(storage: ColdStorageInventory) {
  const sql = getSql();
  memoryStorage = storage;
  if (!sql) return storage;

  try {
    await sql`
      INSERT INTO chiller_inventory (id, data, updated_at)
      VALUES ('current', ${JSON.stringify(storage)}, NOW())
      ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW();
    `;
    return storage;
  } catch (err) {
    return storage;
  }
}

// ----------------- MENU ITEMS SERVICE -----------------
export async function getDbMenuItems(): Promise<MenuItem[]> {
  const sql = getSql();
  if (!sql) return memoryMenuItems;

  try {
    await initDatabase();
    const rows = await sql`
      SELECT 
        id, name, category, price::float, unit,
        min_order as "minOrder", image, description,
        station, available, cost_estimate::float as "costEstimate",
        variations
      FROM menu_items
      ORDER BY LOWER(name) ASC;
    `;
    if (rows.length === 0) return memoryMenuItems;
    return rows as unknown as MenuItem[];
  } catch (err) {
    console.error('Error fetching menu items:', err);
    return memoryMenuItems;
  }
}

export async function createDbMenuItem(item: MenuItem): Promise<MenuItem> {
  const sql = getSql();
  if (!sql) {
    memoryMenuItems = [item, ...memoryMenuItems];
    return item;
  }

  try {
    await initDatabase();
    await sql`
      INSERT INTO menu_items (
        id, name, category, price, unit, min_order, image, description,
        station, available, cost_estimate, variations
      ) VALUES (
        ${item.id}, ${item.name}, ${item.category}, ${item.price},
        ${item.unit || 'hidangan'}, ${item.minOrder || 1}, ${item.image || null},
        ${item.description || ''}, ${item.station || 'wok'},
        ${item.available !== false}, ${item.costEstimate || 0},
        ${item.variations && item.variations.length > 0 ? JSON.stringify(item.variations) : null}::jsonb
      );
    `;
    memoryMenuItems = [item, ...memoryMenuItems.filter(i => i.id !== item.id)];
    return item;
  } catch (err) {
    console.error('Error creating menu item:', err);
    memoryMenuItems = [item, ...memoryMenuItems.filter(i => i.id !== item.id)];
    return item;
  }
}

export async function updateDbMenuItem(id: string, updates: Partial<MenuItem>): Promise<MenuItem | null> {
  const sql = getSql();
  const existing = memoryMenuItems.find(i => i.id === id);
  const updatedItem = existing ? { ...existing, ...updates } : (updates as MenuItem);

  if (!sql) {
    memoryMenuItems = memoryMenuItems.map(i => i.id === id ? { ...i, ...updates } : i);
    return updatedItem;
  }

  try {
    await initDatabase();
    await sql`
      UPDATE menu_items SET
        name = COALESCE(${updates.name}, name),
        category = COALESCE(${updates.category}, category),
        price = COALESCE(${updates.price}, price),
        unit = COALESCE(${updates.unit}, unit),
        min_order = COALESCE(${updates.minOrder}, min_order),
        image = COALESCE(${updates.image}, image),
        description = COALESCE(${updates.description}, description),
        station = COALESCE(${updates.station}, station),
        available = COALESCE(${updates.available}, available),
        cost_estimate = COALESCE(${updates.costEstimate}, cost_estimate),
        variations = COALESCE(${updates.variations !== undefined ? JSON.stringify(updates.variations) : null}::jsonb, variations)
      WHERE id = ${id};
    `;
    memoryMenuItems = memoryMenuItems.map(i => i.id === id ? { ...i, ...updates } : i);
    return updatedItem;
  } catch (err) {
    console.error('Error updating menu item:', err);
    memoryMenuItems = memoryMenuItems.map(i => i.id === id ? { ...i, ...updates } : i);
    return updatedItem;
  }
}

export async function deleteDbMenuItem(id: string): Promise<boolean> {
  const sql = getSql();
  memoryMenuItems = memoryMenuItems.filter(i => i.id !== id);
  if (!sql) return true;

  try {
    await initDatabase();
    await sql`DELETE FROM menu_items WHERE id = ${id};`;
    return true;
  } catch (err) {
    console.error('Error deleting menu item:', err);
    return true;
  }
}

// ----------------- MENU CATEGORIES SERVICE -----------------
export async function getDbCategories(): Promise<MenuCategory[]> {
  const sql = getSql();
  if (!sql) return memoryCategories;

  try {
    await initDatabase();
    const rows = await sql`
      SELECT 
        id, label, icon, subcategories, sort_order as "sortOrder"
      FROM menu_categories
      ORDER BY sort_order ASC, label ASC;
    `;
    if (rows.length === 0) return memoryCategories;
    return rows as unknown as MenuCategory[];
  } catch (err) {
    console.error('Error fetching categories:', err);
    return memoryCategories;
  }
}

export async function createDbCategory(cat: MenuCategory): Promise<MenuCategory> {
  const sql = getSql();
  if (!sql) {
    memoryCategories = [...memoryCategories, cat];
    return cat;
  }

  try {
    await initDatabase();
    await sql`
      INSERT INTO menu_categories (
        id, label, icon, subcategories, sort_order
      ) VALUES (
        ${cat.id}, ${cat.label}, ${cat.icon}, ${cat.subcategories ? JSON.stringify(cat.subcategories) : null}, ${cat.sortOrder ?? 10}
      )
      ON CONFLICT (id) DO UPDATE SET
        label = EXCLUDED.label,
        icon = EXCLUDED.icon,
        subcategories = EXCLUDED.subcategories,
        sort_order = EXCLUDED.sort_order;
    `;
    memoryCategories = [...memoryCategories.filter(c => c.id !== cat.id), cat];
    return cat;
  } catch (err) {
    console.error('Error creating category:', err);
    memoryCategories = [...memoryCategories.filter(c => c.id !== cat.id), cat];
    return cat;
  }
}

export async function updateDbCategory(id: string, updates: Partial<MenuCategory>): Promise<MenuCategory | null> {
  const sql = getSql();
  const existing = memoryCategories.find(c => c.id === id);
  const updatedCat = existing ? { ...existing, ...updates } : (updates as MenuCategory);

  if (!sql) {
    memoryCategories = memoryCategories.map(c => c.id === id ? { ...c, ...updates } : c);
    return updatedCat;
  }

  try {
    await initDatabase();
    await sql`
      UPDATE menu_categories SET
        label = COALESCE(${updates.label}, label),
        icon = COALESCE(${updates.icon}, icon),
        subcategories = COALESCE(${updates.subcategories ? JSON.stringify(updates.subcategories) : null}, subcategories),
        sort_order = COALESCE(${updates.sortOrder}, sort_order)
      WHERE id = ${id};
    `;
    memoryCategories = memoryCategories.map(c => c.id === id ? { ...c, ...updates } : c);
    return updatedCat;
  } catch (err) {
    console.error('Error updating category:', err);
    memoryCategories = memoryCategories.map(c => c.id === id ? { ...c, ...updates } : c);
    return updatedCat;
  }
}

export async function deleteDbCategory(id: string): Promise<boolean> {
  const sql = getSql();
  memoryCategories = memoryCategories.filter(c => c.id !== id);
  if (!sql) return true;

  try {
    await initDatabase();
    await sql`DELETE FROM menu_categories WHERE id = ${id};`;
    return true;
  } catch (err) {
    console.error('Error deleting category:', err);
    return true;
  }
}

// ----------------- KITCHEN STATIONS SERVICE -----------------
export async function getDbStations(): Promise<KitchenStation[]> {
  const sql = getSql();
  if (!sql) return memoryStations;

  try {
    await initDatabase();
    const rows = await sql`
      SELECT 
        id, name, label, icon, description, sort_order as "sortOrder"
      FROM kitchen_stations
      ORDER BY sort_order ASC, name ASC;
    `;
    if (rows.length === 0) return memoryStations;
    return rows as unknown as KitchenStation[];
  } catch (err) {
    console.error('Error fetching stations:', err);
    return memoryStations;
  }
}

export async function createDbStation(station: KitchenStation): Promise<KitchenStation> {
  const sql = getSql();
  if (!sql) {
    memoryStations = [...memoryStations.filter(s => s.id !== station.id), station];
    return station;
  }

  try {
    await initDatabase();
    await sql`
      INSERT INTO kitchen_stations (
        id, name, label, icon, description, sort_order
      ) VALUES (
        ${station.id}, ${station.name}, ${station.label}, ${station.icon},
        ${station.description || ''}, ${station.sortOrder || 0}
      )
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        label = EXCLUDED.label,
        icon = EXCLUDED.icon,
        description = EXCLUDED.description,
        sort_order = EXCLUDED.sort_order;
    `;
    memoryStations = [...memoryStations.filter(s => s.id !== station.id), station];
    return station;
  } catch (err) {
    console.error('Error creating station:', err);
    memoryStations = [...memoryStations.filter(s => s.id !== station.id), station];
    return station;
  }
}

export async function updateDbStation(id: string, updates: Partial<KitchenStation>): Promise<KitchenStation | null> {
  const sql = getSql();
  const existing = memoryStations.find(s => s.id === id);
  const updatedStation = existing ? { ...existing, ...updates } : (updates as KitchenStation);

  if (!sql) {
    memoryStations = memoryStations.map(s => s.id === id ? { ...s, ...updates } : s);
    return updatedStation;
  }

  try {
    await initDatabase();
    await sql`
      UPDATE kitchen_stations SET
        name = COALESCE(${updates.name}, name),
        label = COALESCE(${updates.label}, label),
        icon = COALESCE(${updates.icon}, icon),
        description = COALESCE(${updates.description}, description),
        sort_order = COALESCE(${updates.sortOrder}, sort_order)
      WHERE id = ${id};
    `;
    memoryStations = memoryStations.map(s => s.id === id ? { ...s, ...updates } : s);
    return updatedStation;
  } catch (err) {
    console.error('Error updating station:', err);
    memoryStations = memoryStations.map(s => s.id === id ? { ...s, ...updates } : s);
    return updatedStation;
  }
}

export async function deleteDbStation(id: string): Promise<boolean> {
  const sql = getSql();
  memoryStations = memoryStations.filter(s => s.id !== id);
  if (!sql) return true;

  try {
    await initDatabase();
    await sql`DELETE FROM kitchen_stations WHERE id = ${id};`;
    return true;
  } catch (err) {
    console.error('Error deleting station:', err);
    return true;
  }
}

// ----------------- POS SHIFTS SERVICE -----------------
export async function getDbShifts(): Promise<PosShift[]> {
  const sql = getSql();
  if (!sql) return memoryShifts;

  try {
    await initDatabase();
    const rows = await sql`
      SELECT 
        id,
        cashier_name as "cashierName",
        start_time as "startTime",
        end_time as "endTime",
        starting_float::float as "startingFloat",
        status,
        expected_cash::float as "expectedCash",
        actual_cash::float as "actualCash",
        cash_difference::float as "cashDifference",
        cash_sales::float as "cashSales",
        qr_sales::float as "qrSales",
        card_sales::float as "cardSales",
        total_sales::float as "totalSales",
        total_orders as "totalOrders",
        notes,
        created_at as "createdAt",
        closed_at as "closedAt"
      FROM pos_shifts
      ORDER BY created_at DESC;
    `;
    return rows as PosShift[];
  } catch (e) {
    console.warn('Fallback to memory shifts on getDbShifts:', e);
    return memoryShifts;
  }
}

export async function getDbActiveShift(): Promise<PosShift | null> {
  const sql = getSql();
  if (!sql) {
    return memoryShifts.find((s) => s.status === 'open') || null;
  }

  try {
    await initDatabase();
    const rows = await sql`
      SELECT 
        id,
        cashier_name as "cashierName",
        start_time as "startTime",
        end_time as "endTime",
        starting_float::float as "startingFloat",
        status,
        expected_cash::float as "expectedCash",
        actual_cash::float as "actualCash",
        cash_difference::float as "cashDifference",
        cash_sales::float as "cashSales",
        qr_sales::float as "qrSales",
        card_sales::float as "cardSales",
        total_sales::float as "totalSales",
        total_orders as "totalOrders",
        notes,
        created_at as "createdAt",
        closed_at as "closedAt"
      FROM pos_shifts
      WHERE status = 'open'
      ORDER BY created_at DESC
      LIMIT 1;
    `;
    return (rows[0] as PosShift) || null;
  } catch (e) {
    console.warn('Fallback to memory shifts on getDbActiveShift:', e);
    return memoryShifts.find((s) => s.status === 'open') || null;
  }
}

export async function createDbShift(shift: PosShift): Promise<PosShift> {
  const sql = getSql();
  if (!sql) {
    memoryShifts = [shift, ...memoryShifts];
    return shift;
  }

  try {
    await initDatabase();
    await sql`
      INSERT INTO pos_shifts (
        id, cashier_name, start_time, end_time, starting_float, status,
        expected_cash, actual_cash, cash_difference, cash_sales, qr_sales,
        card_sales, total_sales, total_orders, notes, created_at
      ) VALUES (
        ${shift.id}, ${shift.cashierName}, ${shift.startTime}, ${shift.endTime || null},
        ${shift.startingFloat}, ${shift.status}, ${shift.expectedCash || null},
        ${shift.actualCash || null}, ${shift.cashDifference || null},
        ${shift.cashSales || 0}, ${shift.qrSales || 0}, ${shift.cardSales || 0},
        ${shift.totalSales || 0}, ${shift.totalOrders || 0}, ${shift.notes || null},
        NOW()
      );
    `;
    return shift;
  } catch (e) {
    console.warn('Fallback createDbShift memory:', e);
    memoryShifts = [shift, ...memoryShifts];
    return shift;
  }
}

export async function updateDbShift(id: string, updates: Partial<PosShift>): Promise<PosShift | null> {
  const sql = getSql();
  if (!sql) {
    const idx = memoryShifts.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    memoryShifts[idx] = { ...memoryShifts[idx], ...updates };
    return memoryShifts[idx];
  }

  try {
    await initDatabase();
    await sql`
      UPDATE pos_shifts
      SET 
        status = COALESCE(${updates.status}, status),
        end_time = COALESCE(${updates.endTime}, end_time),
        expected_cash = COALESCE(${updates.expectedCash}, expected_cash),
        actual_cash = COALESCE(${updates.actualCash}, actual_cash),
        cash_difference = COALESCE(${updates.cashDifference}, cash_difference),
        cash_sales = COALESCE(${updates.cashSales}, cash_sales),
        qr_sales = COALESCE(${updates.qrSales}, qr_sales),
        card_sales = COALESCE(${updates.cardSales}, card_sales),
        total_sales = COALESCE(${updates.totalSales}, total_sales),
        total_orders = COALESCE(${updates.totalOrders}, total_orders),
        notes = COALESCE(${updates.notes}, notes),
        closed_at = ${updates.status === 'closed' ? updates.closedAt || new Date().toISOString() : null}
      WHERE id = ${id};
    `;

    const updated = await sql`
      SELECT 
        id,
        cashier_name as "cashierName",
        start_time as "startTime",
        end_time as "endTime",
        starting_float::float as "startingFloat",
        status,
        expected_cash::float as "expectedCash",
        actual_cash::float as "actualCash",
        cash_difference::float as "cashDifference",
        cash_sales::float as "cashSales",
        qr_sales::float as "qrSales",
        card_sales::float as "cardSales",
        total_sales::float as "totalSales",
        total_orders as "totalOrders",
        notes,
        created_at as "createdAt",
        closed_at as "closedAt"
      FROM pos_shifts
      WHERE id = ${id};
    `;
    return (updated[0] as PosShift) || null;
  } catch (e) {
    console.warn('Fallback updateDbShift memory:', e);
    const idx = memoryShifts.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    memoryShifts[idx] = { ...memoryShifts[idx], ...updates };
    return memoryShifts[idx];
  }
}

