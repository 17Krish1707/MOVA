import crypto from 'node:crypto';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { ensureSafeUniqueTrackingCodeIndex } from '../config/dbSafety';
import { User } from '../models/user.model';
import { Driver, type DriverStatusType } from '../models/driver.model';
import { Vehicle, type VehicleStatusType, type VehicleType } from '../models/vehicle.model';
import { Delivery } from '../models/delivery.model';
import { Route, type RouteStatus, type RouteStopStatus } from '../models/route.model';
import {
  Incident,
  type IncidentCategory,
  type IncidentSeverity,
  type IncidentStatus,
} from '../models/incident.model';

dotenv.config();

const REQUIRED_DB_NAME = 'mova_demo';
const BCRYPT_ROUNDS = 12;
const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

const daysAgo = (days: number, hourOffset = 10): Date => {
  const base = Date.now() - days * DAY_MS;
  return new Date(base - (12 - hourOffset) * 60 * 60 * 1000);
};

/**
 * Returns a timestamp safely inside today's Asia/Kolkata (UTC+05:30) operational day.
 */
const todayInIST = (minutesSinceMidnightIST: number): Date => {
  const now = new Date();
  const istNow = new Date(now.getTime() + IST_OFFSET_MS);
  const startOfTodayISTinUTC =
    Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate(), 0, 0, 0, 0) -
    IST_OFFSET_MS;
  return new Date(startOfTodayISTinUTC + minutesSinceMidnightIST * MINUTE_MS);
};

const ensureDemoAccount = async (): Promise<string> => {
  const email = (process.env.DEMO_USER_EMAIL || 'demo-viewer@mova.demo').trim();
  const normalizedEmail = email.toLowerCase();

  const existing = await User.findOne({ normalizedEmail });
  if (existing) {
    if (existing.role === 'viewer' && existing.isActive) {
      existing.role = 'demo';
      await existing.save();
      return 'migrated_viewer_to_demo';
    }
    if (existing.role !== 'demo' || !existing.isActive) {
      throw new Error(
        `Existing account '${normalizedEmail}' is not an active demo account (role=${existing.role}, isActive=${existing.isActive}). Aborting without modifying it.`
      );
    }
    return 'verified_existing';
  }

  const randomSecret = crypto.randomBytes(32).toString('hex');
  const passwordHash = await bcrypt.hash(randomSecret, BCRYPT_ROUNDS);
  await User.create({
    email,
    normalizedEmail,
    passwordHash,
    role: 'demo',
    isActive: true,
  });
  return 'created';
};

const seedDemoData = async () => {
  const connected = await connectDB();
  if (!connected) {
    console.error('[MOVA Demo Seeder] ❌ MONGODB_URI is required and must point to mova_demo.');
    process.exit(1);
  }

  try {
    const dbName = mongoose.connection.name;
    if (dbName !== REQUIRED_DB_NAME) {
      console.error(
        `[MOVA Demo Seeder] ❌ SAFETY ABORT: Connected database is '${dbName}', expected '${REQUIRED_DB_NAME}'.`
      );
      process.exit(1);
    }

    // 1. Ensure all model indexes
    const { indexCreated } = await ensureSafeUniqueTrackingCodeIndex();
    if (!indexCreated) {
      throw new Error('Failed to verify/create unique trackingCode index on deliveries.');
    }
    await Promise.all([
      User.createIndexes(),
      Driver.createIndexes(),
      Vehicle.createIndexes(),
      Route.createIndexes(),
      Incident.createIndexes(),
    ]);

    const isReset = process.argv.includes('--reset');
    if (isReset) {
      await Promise.all([
        Delivery.collection.deleteMany({}),
        Driver.collection.deleteMany({}),
        Vehicle.collection.deleteMany({}),
        Route.collection.deleteMany({}),
        Incident.collection.deleteMany({}),
      ]);
      console.log('[MOVA Demo Seeder] Cleared operational collections in mova_demo for clean reset.');
    }

    // 2. Ensure demo account safely
    const demoAccountStatus = await ensureDemoAccount();

    const now = new Date();
    const today0900 = todayInIST(9 * 60);
    const today0930 = todayInIST(9 * 60 + 30);
    const today1015 = todayInIST(10 * 60 + 15);
    const today1100 = todayInIST(11 * 60);

    // 3. Seed 8 Vehicles (idempotent upsert by plateNumber)
    const vehicleSeeds: Array<{
      plateNumber: string;
      type: VehicleType;
      capacityKg: number;
      fuelOrBatteryPercent: number;
      status: VehicleStatusType;
      assignedDriverName: string | null;
      isActive: boolean;
      createdAt: Date;
    }> = [
      { plateNumber: 'MH01DM01', type: 'Electric Van', capacityKg: 650, fuelOrBatteryPercent: 84, status: 'active', assignedDriverName: 'Aarav Kulkarni', isActive: true, createdAt: daysAgo(60) },
      { plateNumber: 'MH01DM02', type: 'EV Truck', capacityKg: 1400, fuelOrBatteryPercent: 78, status: 'active', assignedDriverName: 'Rohan Deshmukh', isActive: true, createdAt: daysAgo(58) },
      { plateNumber: 'MH01DM03', type: 'Standard Van', capacityKg: 900, fuelOrBatteryPercent: 66, status: 'active', assignedDriverName: 'Vikram Nair', isActive: true, createdAt: daysAgo(55) },
      { plateNumber: 'MH01DM04', type: 'Electric Van', capacityKg: 650, fuelOrBatteryPercent: 92, status: 'idle', assignedDriverName: 'Priya Sharma', isActive: true, createdAt: daysAgo(50) },
      { plateNumber: 'MH01DM05', type: 'Cargo Bike', capacityKg: 180, fuelOrBatteryPercent: 89, status: 'idle', assignedDriverName: 'Kabir Mehta', isActive: true, createdAt: daysAgo(45) },
      { plateNumber: 'MH01DM06', type: 'Standard Van', capacityKg: 950, fuelOrBatteryPercent: 74, status: 'idle', assignedDriverName: 'Neha Verma', isActive: true, createdAt: daysAgo(40) },
      { plateNumber: 'MH01DM07', type: 'EV Truck', capacityKg: 1500, fuelOrBatteryPercent: 41, status: 'maintenance', assignedDriverName: 'Arjun Patel', isActive: true, createdAt: daysAgo(35) },
      { plateNumber: 'MH01DM08', type: 'Cargo Bike', capacityKg: 160, fuelOrBatteryPercent: 100, status: 'idle', assignedDriverName: null, isActive: false, createdAt: daysAgo(80) },
    ];

    let vehiclesInserted = 0;
    const vehicleByPlate = new Map<string, mongoose.Types.ObjectId>();
    for (const v of vehicleSeeds) {
      const res = await Vehicle.collection.updateOne(
        { plateNumber: v.plateNumber },
        {
          $setOnInsert: {
            ...v,
            updatedAt: v.createdAt,
          },
        },
        { upsert: true }
      );
      if (res.upsertedCount > 0) vehiclesInserted++;
      const doc = await Vehicle.findOne({ plateNumber: v.plateNumber }).lean();
      if (!doc) throw new Error(`Missing vehicle '${v.plateNumber}' after upsert.`);
      vehicleByPlate.set(v.plateNumber, doc._id as mongoose.Types.ObjectId);
    }

    // 4. Seed 8 Drivers (idempotent upsert by phone)
    const driverSeeds: Array<{
      name: string;
      phone: string;
      avatar: string;
      status: DriverStatusType;
      vehiclePlate: string;
      rating: number;
      batteryPercent: number;
      currentLocationName: string;
      isActive: boolean;
      createdAt: Date;
    }> = [
      { name: 'Aarav Kulkarni', phone: '+910000001001', avatar: '', status: 'on_delivery', vehiclePlate: 'MH01DM01', rating: 4.9, batteryPercent: 84, currentLocationName: 'Andheri West Corridor', isActive: true, createdAt: daysAgo(60) },
      { name: 'Rohan Deshmukh', phone: '+910000001002', avatar: '', status: 'on_delivery', vehiclePlate: 'MH01DM02', rating: 4.8, batteryPercent: 78, currentLocationName: 'Bandra Kurla Complex', isActive: true, createdAt: daysAgo(58) },
      { name: 'Vikram Nair', phone: '+910000001003', avatar: '', status: 'on_delivery', vehiclePlate: 'MH01DM03', rating: 4.7, batteryPercent: 66, currentLocationName: 'Lower Parel Junction', isActive: true, createdAt: daysAgo(55) },
      { name: 'Priya Sharma', phone: '+910000001004', avatar: '', status: 'available', vehiclePlate: 'MH01DM04', rating: 4.95, batteryPercent: 92, currentLocationName: 'Powai Dispatch Hub', isActive: true, createdAt: daysAgo(50) },
      { name: 'Kabir Mehta', phone: '+910000001005', avatar: '', status: 'available', vehiclePlate: 'MH01DM05', rating: 4.85, batteryPercent: 89, currentLocationName: 'Dadar Central Hub', isActive: true, createdAt: daysAgo(45) },
      { name: 'Neha Verma', phone: '+910000001006', avatar: '', status: 'available', vehiclePlate: 'MH01DM06', rating: 4.9, batteryPercent: 74, currentLocationName: 'Goregaon East Depot', isActive: true, createdAt: daysAgo(40) },
      { name: 'Arjun Patel', phone: '+910000001007', avatar: '', status: 'resting', vehiclePlate: 'MH01DM07', rating: 4.6, batteryPercent: 41, currentLocationName: 'Thane West Staging', isActive: true, createdAt: daysAgo(35) },
      { name: 'Siddharth Rao', phone: '+910000001008', avatar: '', status: 'offline', vehiclePlate: 'MH01DM08', rating: 4.5, batteryPercent: 100, currentLocationName: 'Navi Mumbai Depot', isActive: false, createdAt: daysAgo(80) },
    ];

    let driversInserted = 0;
    const driverByName = new Map<string, { id: mongoose.Types.ObjectId; vehiclePlate: string }>();
    for (const d of driverSeeds) {
      const vehId = vehicleByPlate.get(d.vehiclePlate);
      const res = await Driver.collection.updateOne(
        { phone: d.phone },
        {
          $setOnInsert: {
            ...d,
            vehicleId: vehId ? String(vehId) : '',
            completedDeliveriesToday: 0,
            updatedAt: d.createdAt,
          },
        },
        { upsert: true }
      );
      if (res.upsertedCount > 0) driversInserted++;
      const doc = await Driver.findOne({ phone: d.phone }).lean();
      if (!doc) throw new Error(`Missing driver '${d.phone}' after upsert.`);
      driverByName.set(d.name, {
        id: doc._id as mongoose.Types.ObjectId,
        vehiclePlate: d.vehiclePlate,
      });
    }

    // 5. Seed 26 Deliveries (MOV-DEMO-0001 .. MOV-DEMO-0026)
    const deliverySeeds: Array<{
      trackingCode: string;
      customerName: string;
      customerPhone: string;
      destinationAddress: string;
      destinationCity: string;
      driverName: string | null;
      status: 'pending' | 'in_transit' | 'delayed' | 'delivered' | 'cancelled';
      priority: 'low' | 'normal' | 'high' | 'urgent';
      eta: Date;
      packagesCount: number;
      weightKg: number;
      notes?: string;
      createdAt: Date;
      deliveredAt: Date | null;
    }> = [
      // Today (IST) - 9 deliveries
      { trackingCode: 'MOV-DEMO-0001', customerName: 'Zenith Retail Studio', customerPhone: '+910000002001', destinationAddress: '14 Link Road, Andheri West', destinationCity: 'Mumbai', driverName: 'Aarav Kulkarni', status: 'delivered', priority: 'high', eta: today0930, packagesCount: 3, weightKg: 14.5, notes: 'Route stop 1 completed', createdAt: today0900, deliveredAt: today0930 },
      { trackingCode: 'MOV-DEMO-0002', customerName: 'Horizon Diagnostics', customerPhone: '+910000002002', destinationAddress: '82 SV Road, Santacruz West', destinationCity: 'Mumbai', driverName: 'Aarav Kulkarni', status: 'in_transit', priority: 'urgent', eta: new Date(now.getTime() + 45 * MINUTE_MS), packagesCount: 2, weightKg: 8.2, notes: 'Temperature-sensitive parcel', createdAt: today0900, deliveredAt: null },
      { trackingCode: 'MOV-DEMO-0003', customerName: 'Kora Home & Living', customerPhone: '+910000002003', destinationAddress: '219 Hill Road, Bandra West', destinationCity: 'Mumbai', driverName: 'Aarav Kulkarni', status: 'in_transit', priority: 'normal', eta: new Date(now.getTime() + 85 * MINUTE_MS), packagesCount: 4, weightKg: 21.0, createdAt: today0900, deliveredAt: null },
      { trackingCode: 'MOV-DEMO-0004', customerName: 'Apex Electronics Hub', customerPhone: '+910000002004', destinationAddress: 'Plot G-18, BKC', destinationCity: 'Mumbai', driverName: 'Rohan Deshmukh', status: 'in_transit', priority: 'high', eta: new Date(now.getTime() + 60 * MINUTE_MS), packagesCount: 6, weightKg: 38.4, createdAt: today0930, deliveredAt: null },
      { trackingCode: 'MOV-DEMO-0005', customerName: 'Veridian Pharma', customerPhone: '+910000002005', destinationAddress: '55 LBS Marg, Kurla West', destinationCity: 'Mumbai', driverName: 'Rohan Deshmukh', status: 'in_transit', priority: 'urgent', eta: new Date(now.getTime() + 110 * MINUTE_MS), packagesCount: 5, weightKg: 26.8, createdAt: today0930, deliveredAt: null },
      { trackingCode: 'MOV-DEMO-0006', customerName: 'Metro Office Supplies', customerPhone: '+910000002006', destinationAddress: '92 Senapati Bapat Marg, Lower Parel', destinationCity: 'Mumbai', driverName: 'Vikram Nair', status: 'delayed', priority: 'high', eta: new Date(now.getTime() + 90 * MINUTE_MS), packagesCount: 7, weightKg: 42.5, notes: 'Delayed at Western Express Highway', createdAt: today0900, deliveredAt: null },
      { trackingCode: 'MOV-DEMO-0007', customerName: 'Solstice Cafe Roasters', customerPhone: '+910000002007', destinationAddress: '11 Hiranandani Gardens, Powai', destinationCity: 'Mumbai', driverName: 'Priya Sharma', status: 'delivered', priority: 'normal', eta: today1015, packagesCount: 2, weightKg: 11.4, createdAt: today0900, deliveredAt: today1015 },
      { trackingCode: 'MOV-DEMO-0008', customerName: 'Nimbus Apparel', customerPhone: '+910000002008', destinationAddress: '38 Chandivali Farm Road', destinationCity: 'Mumbai', driverName: 'Priya Sharma', status: 'delivered', priority: 'normal', eta: today1100, packagesCount: 3, weightKg: 15.0, createdAt: today0930, deliveredAt: today1100 },
      { trackingCode: 'MOV-DEMO-0009', customerName: 'Crestline Books & Print', customerPhone: '+910000002009', destinationAddress: '404 Gokhale Road, Dadar West', destinationCity: 'Mumbai', driverName: null, status: 'pending', priority: 'normal', eta: new Date(now.getTime() + 180 * MINUTE_MS), packagesCount: 2, weightKg: 9.5, createdAt: today1015, deliveredAt: null },

      // Days 2-6 (within 7d) - 5 deliveries
      { trackingCode: 'MOV-DEMO-0010', customerName: 'Orion Precision Tools', customerPhone: '+910000002010', destinationAddress: '19 MIDC Cross Road, Andheri East', destinationCity: 'Mumbai', driverName: 'Kabir Mehta', status: 'delivered', priority: 'high', eta: daysAgo(2, 13), packagesCount: 3, weightKg: 18.2, createdAt: daysAgo(2, 9), deliveredAt: daysAgo(2, 12) },
      { trackingCode: 'MOV-DEMO-0011', customerName: 'Bayside Grocers', customerPhone: '+910000002011', destinationAddress: '71 Carter Road, Bandra West', destinationCity: 'Mumbai', driverName: 'Kabir Mehta', status: 'delivered', priority: 'normal', eta: daysAgo(2, 14), packagesCount: 4, weightKg: 22.6, createdAt: daysAgo(2, 9), deliveredAt: daysAgo(2, 13) },
      { trackingCode: 'MOV-DEMO-0012', customerName: 'Nova Optics', customerPhone: '+910000002012', destinationAddress: '64 Goregaon Link Road', destinationCity: 'Mumbai', driverName: 'Neha Verma', status: 'delivered', priority: 'low', eta: daysAgo(4, 15), packagesCount: 1, weightKg: 4.5, createdAt: daysAgo(4, 10), deliveredAt: daysAgo(4, 14) },
      { trackingCode: 'MOV-DEMO-0013', customerName: 'Aurelia Artisans', customerPhone: '+910000002013', destinationAddress: '28 Juhu Tara Road', destinationCity: 'Mumbai', driverName: null, status: 'pending', priority: 'urgent', eta: new Date(now.getTime() + 150 * MINUTE_MS), packagesCount: 2, weightKg: 7.0, createdAt: daysAgo(5, 11), deliveredAt: null },
      { trackingCode: 'MOV-DEMO-0014', customerName: 'Harbor Hardware', customerPhone: '+910000002014', destinationAddress: '105 Dockyard Road, Mazgaon', destinationCity: 'Mumbai', driverName: null, status: 'cancelled', priority: 'low', eta: daysAgo(6, 16), packagesCount: 3, weightKg: 19.0, notes: 'Cancelled by sender prior to dispatch', createdAt: daysAgo(6, 9), deliveredAt: null },

      // Days 10-25 (within 30d) - 7 deliveries
      { trackingCode: 'MOV-DEMO-0015', customerName: 'Vanguard Textiles', customerPhone: '+910000002015', destinationAddress: '12 Worli Sea Face', destinationCity: 'Mumbai', driverName: 'Neha Verma', status: 'delivered', priority: 'high', eta: daysAgo(12, 13), packagesCount: 5, weightKg: 31.0, createdAt: daysAgo(12, 9), deliveredAt: daysAgo(12, 12) },
      { trackingCode: 'MOV-DEMO-0016', customerName: 'Pinnacle Packaging', customerPhone: '+910000002016', destinationAddress: '88 Prabhadevi Lane', destinationCity: 'Mumbai', driverName: 'Neha Verma', status: 'delivered', priority: 'normal', eta: daysAgo(12, 14), packagesCount: 4, weightKg: 24.4, createdAt: daysAgo(12, 9), deliveredAt: daysAgo(12, 13) },
      { trackingCode: 'MOV-DEMO-0017', customerName: 'Lumen Medicals', customerPhone: '+910000002017', destinationAddress: '43 Sion Trombay Road', destinationCity: 'Mumbai', driverName: 'Priya Sharma', status: 'delivered', priority: 'urgent', eta: daysAgo(16, 12), packagesCount: 2, weightKg: 6.8, createdAt: daysAgo(16, 8), deliveredAt: daysAgo(16, 11) },
      { trackingCode: 'MOV-DEMO-0018', customerName: 'Westcoast Logistics Hub', customerPhone: '+910000002018', destinationAddress: '201 Ghodbunder Road', destinationCity: 'Thane', driverName: 'Arjun Patel', status: 'delivered', priority: 'normal', eta: daysAgo(19, 15), packagesCount: 8, weightKg: 54.2, createdAt: daysAgo(19, 10), deliveredAt: daysAgo(19, 14) },
      { trackingCode: 'MOV-DEMO-0019', customerName: 'Cobalt Tech Park', customerPhone: '+910000002019', destinationAddress: '9 Vikhroli Parksite', destinationCity: 'Mumbai', driverName: 'Kabir Mehta', status: 'delivered', priority: 'normal', eta: daysAgo(22, 14), packagesCount: 3, weightKg: 12.1, createdAt: daysAgo(22, 9), deliveredAt: daysAgo(22, 13) },
      { trackingCode: 'MOV-DEMO-0020', customerName: 'Marigold Florists', customerPhone: '+910000002020', destinationAddress: '61 Matunga East', destinationCity: 'Mumbai', driverName: 'Priya Sharma', status: 'delivered', priority: 'high', eta: daysAgo(25, 11), packagesCount: 2, weightKg: 5.4, createdAt: daysAgo(25, 8), deliveredAt: daysAgo(25, 10) },
      { trackingCode: 'MOV-DEMO-0021', customerName: 'Sterling Traders', customerPhone: '+910000002021', destinationAddress: '33 Mulund Check Naka', destinationCity: 'Mumbai', driverName: null, status: 'cancelled', priority: 'normal', eta: daysAgo(27, 16), packagesCount: 4, weightKg: 20.0, createdAt: daysAgo(27, 10), deliveredAt: null },

      // Days 35-80 (within 90d) - 5 deliveries
      { trackingCode: 'MOV-DEMO-0022', customerName: 'Atlas Footwear', customerPhone: '+910000002022', destinationAddress: '77 Malad Link Road', destinationCity: 'Mumbai', driverName: 'Priya Sharma', status: 'delivered', priority: 'normal', eta: daysAgo(38, 14), packagesCount: 5, weightKg: 28.0, createdAt: daysAgo(38, 9), deliveredAt: daysAgo(38, 13) },
      { trackingCode: 'MOV-DEMO-0023', customerName: 'Beacon Stationery', customerPhone: '+910000002023', destinationAddress: '15 Kandivali East', destinationCity: 'Mumbai', driverName: 'Kabir Mehta', status: 'delivered', priority: 'low', eta: daysAgo(49, 15), packagesCount: 2, weightKg: 9.2, createdAt: daysAgo(49, 10), deliveredAt: daysAgo(49, 14) },
      { trackingCode: 'MOV-DEMO-0024', customerName: 'Saffron Foods', customerPhone: '+910000002024', destinationAddress: '52 Vashi Sector 17', destinationCity: 'Navi Mumbai', driverName: 'Arjun Patel', status: 'delivered', priority: 'high', eta: daysAgo(62, 13), packagesCount: 6, weightKg: 35.5, createdAt: daysAgo(62, 9), deliveredAt: daysAgo(62, 12) },
      { trackingCode: 'MOV-DEMO-0025', customerName: 'Vertex Systems', customerPhone: '+910000002025', destinationAddress: '118 Chembur Camp', destinationCity: 'Mumbai', driverName: 'Neha Verma', status: 'delivered', priority: 'normal', eta: daysAgo(74, 14), packagesCount: 3, weightKg: 14.8, createdAt: daysAgo(74, 10), deliveredAt: daysAgo(74, 13) },
      { trackingCode: 'MOV-DEMO-0026', customerName: 'Coastal Imports', customerPhone: '+910000002026', destinationAddress: '41 Colaba Causeway', destinationCity: 'Mumbai', driverName: null, status: 'cancelled', priority: 'low', eta: daysAgo(82, 16), packagesCount: 2, weightKg: 11.0, createdAt: daysAgo(82, 10), deliveredAt: null },
    ];

    let deliveriesInserted = 0;
    const deliveryByCode = new Map<string, { id: mongoose.Types.ObjectId; doc: (typeof deliverySeeds)[number] }>();
    for (const del of deliverySeeds) {
      const driverMeta = del.driverName ? driverByName.get(del.driverName) : undefined;
      const vehId = driverMeta ? vehicleByPlate.get(driverMeta.vehiclePlate) : undefined;

      const res = await Delivery.collection.updateOne(
        { trackingCode: del.trackingCode },
        {
          $setOnInsert: {
            trackingCode: del.trackingCode,
            customerName: del.customerName,
            customerPhone: del.customerPhone,
            destinationAddress: del.destinationAddress,
            destinationCity: del.destinationCity,
            driverId: driverMeta ? driverMeta.id : null,
            driverName: del.driverName,
            vehicleId: vehId ?? null,
            vehiclePlate: driverMeta ? driverMeta.vehiclePlate : null,
            completedByDriver: del.status === 'delivered' && driverMeta ? driverMeta.id : null,
            deliveredAt: del.deliveredAt,
            status: del.status,
            priority: del.priority,
            eta: del.eta,
            packagesCount: del.packagesCount,
            weightKg: del.weightKg,
            notes: del.notes,
            createdAt: del.createdAt,
            updatedAt: del.deliveredAt ?? del.createdAt,
          },
        },
        { upsert: true }
      );
      if (res.upsertedCount > 0) deliveriesInserted++;
      const doc = await Delivery.findOne({ trackingCode: del.trackingCode }).lean();
      if (!doc) throw new Error(`Missing delivery '${del.trackingCode}' after upsert.`);
      deliveryByCode.set(del.trackingCode, { id: doc._id as mongoose.Types.ObjectId, doc: del });
    }

    // 6. Seed 4 Routes (idempotent upsert by routeCode)
    const buildStop = (code: string, sequence: number, status: RouteStopStatus, completedAt: Date | null) => {
      const entry = deliveryByCode.get(code);
      if (!entry) throw new Error(`Missing delivery '${code}' for route stop.`);
      return {
        deliveryId: entry.id,
        sequence,
        status,
        trackingCode: entry.doc.trackingCode,
        customerName: entry.doc.customerName,
        destinationAddress: entry.doc.destinationAddress,
        destinationCity: entry.doc.destinationCity,
        completedAt,
      };
    };

    const routeSeeds: Array<{
      routeCode: string;
      driverName: string;
      status: RouteStatus;
      startedAt: Date | null;
      completedAt: Date | null;
      createdAt: Date;
      stops: ReturnType<typeof buildStop>[];
    }> = [
      {
        routeCode: 'DEMO-RT-01',
        driverName: 'Aarav Kulkarni',
        status: 'in_progress',
        startedAt: today0900,
        completedAt: null,
        createdAt: today0900,
        stops: [
          buildStop('MOV-DEMO-0001', 1, 'completed', today0930),
          buildStop('MOV-DEMO-0002', 2, 'pending', null),
          buildStop('MOV-DEMO-0003', 3, 'pending', null),
        ],
      },
      {
        routeCode: 'DEMO-RT-02',
        driverName: 'Rohan Deshmukh',
        status: 'planned',
        startedAt: null,
        completedAt: null,
        createdAt: today0930,
        stops: [
          buildStop('MOV-DEMO-0004', 1, 'pending', null),
          buildStop('MOV-DEMO-0005', 2, 'pending', null),
        ],
      },
      {
        routeCode: 'DEMO-RT-03',
        driverName: 'Kabir Mehta',
        status: 'completed',
        startedAt: daysAgo(2, 10),
        completedAt: daysAgo(2, 13),
        createdAt: daysAgo(2, 9),
        stops: [
          buildStop('MOV-DEMO-0010', 1, 'completed', daysAgo(2, 12)),
          buildStop('MOV-DEMO-0011', 2, 'completed', daysAgo(2, 13)),
        ],
      },
      {
        routeCode: 'DEMO-RT-04',
        driverName: 'Neha Verma',
        status: 'completed',
        startedAt: daysAgo(12, 10),
        completedAt: daysAgo(12, 13),
        createdAt: daysAgo(12, 9),
        stops: [
          buildStop('MOV-DEMO-0015', 1, 'completed', daysAgo(12, 12)),
          buildStop('MOV-DEMO-0016', 2, 'completed', daysAgo(12, 13)),
        ],
      },
    ];

    let routesInserted = 0;
    for (const r of routeSeeds) {
      const driverMeta = driverByName.get(r.driverName);
      if (!driverMeta) throw new Error(`Missing driver '${r.driverName}' for route '${r.routeCode}'.`);
      const vehId = vehicleByPlate.get(driverMeta.vehiclePlate);
      if (!vehId) throw new Error(`Missing vehicle '${driverMeta.vehiclePlate}' for route '${r.routeCode}'.`);

      const res = await Route.collection.updateOne(
        { routeCode: r.routeCode },
        {
          $setOnInsert: {
            routeCode: r.routeCode,
            driverId: driverMeta.id,
            driverName: r.driverName,
            vehicleId: vehId,
            vehiclePlate: driverMeta.vehiclePlate,
            stops: r.stops,
            status: r.status,
            startedAt: r.startedAt,
            completedAt: r.completedAt,
            createdAt: r.createdAt,
            updatedAt: r.completedAt ?? r.startedAt ?? r.createdAt,
          },
        },
        { upsert: true }
      );
      if (res.upsertedCount > 0) routesInserted++;
    }

    // 7. Seed 6 Incidents (idempotent upsert by natural key [type, trackingCode, description])
    const incidentSeeds: Array<{
      trackingCode: string | null;
      type: IncidentCategory;
      severity: IncidentSeverity;
      description: string;
      status: IncidentStatus;
      resolved: boolean;
      resolutionNotes: string;
      createdAt: Date;
      resolvedAt: Date | null;
    }> = [
      {
        trackingCode: 'MOV-DEMO-0006',
        type: 'Traffic Delay',
        severity: 'high',
        description: '[DEMO-INC-01] Heavy congestion on Western Express Highway delaying Lower Parel drop.',
        status: 'open',
        resolved: false,
        resolutionNotes: '',
        createdAt: today0930,
        resolvedAt: null,
      },
      {
        trackingCode: null,
        type: 'Vehicle Malfunction',
        severity: 'medium',
        description: '[DEMO-INC-02] Scheduled battery thermal check required for MH01DM07 in Thane depot.',
        status: 'open',
        resolved: false,
        resolutionNotes: '',
        createdAt: daysAgo(1, 14),
        resolvedAt: null,
      },
      {
        trackingCode: 'MOV-DEMO-0010',
        type: 'Customer Unavailable',
        severity: 'low',
        description: '[DEMO-INC-03] Receiving bay closed on initial arrival; re-attempted 40 minutes later.',
        status: 'resolved',
        resolved: true,
        resolutionNotes: 'Warehouse supervisor signed manifest on second attempt.',
        createdAt: daysAgo(2, 11),
        resolvedAt: daysAgo(2, 12),
      },
      {
        trackingCode: 'MOV-DEMO-0015',
        type: 'Address Error',
        severity: 'medium',
        description: '[DEMO-INC-04] Gate wing number missing on manifest; verified via dispatch desk.',
        status: 'resolved',
        resolved: true,
        resolutionNotes: 'Confirmed Wing B entrance with consignee contact.',
        createdAt: daysAgo(12, 10),
        resolvedAt: daysAgo(12, 11),
      },
      {
        trackingCode: 'MOV-DEMO-0018',
        type: 'Traffic Delay',
        severity: 'low',
        description: '[DEMO-INC-05] Monsoon diversion near Ghodbunder toll plaza.',
        status: 'resolved',
        resolved: true,
        resolutionNotes: 'Driver rerouted via Eastern Express corridor; delivered on time.',
        createdAt: daysAgo(19, 11),
        resolvedAt: daysAgo(19, 13),
      },
      {
        trackingCode: 'MOV-DEMO-0024',
        type: 'Vehicle Malfunction',
        severity: 'high',
        description: '[DEMO-INC-06] Auxiliary tire pressure alert resolved before Vashi bridge crossing.',
        status: 'resolved',
        resolved: true,
        resolutionNotes: 'Cleared at Navi Mumbai service bay; cargo transferred without delay.',
        createdAt: daysAgo(62, 10),
        resolvedAt: daysAgo(62, 11),
      },
    ];

    let incidentsInserted = 0;
    for (const inc of incidentSeeds) {
      const delEntry = inc.trackingCode ? deliveryByCode.get(inc.trackingCode) : undefined;
      const res = await Incident.collection.updateOne(
        { description: inc.description },
        {
          $setOnInsert: {
            deliveryId: delEntry ? delEntry.id : null,
            trackingCode: inc.trackingCode,
            type: inc.type,
            severity: inc.severity,
            description: inc.description,
            status: inc.status,
            resolved: inc.resolved,
            resolutionNotes: inc.resolutionNotes,
            resolvedAt: inc.resolvedAt,
            createdAt: inc.createdAt,
            updatedAt: inc.resolvedAt ?? inc.createdAt,
          },
        },
        { upsert: true }
      );
      if (res.upsertedCount > 0) incidentsInserted++;
    }

    console.log(
      JSON.stringify(
        {
          database: dbName,
          demoViewerAccount: demoAccountStatus,
          inserted: {
            vehicles: vehiclesInserted,
            drivers: driversInserted,
            deliveries: deliveriesInserted,
            routes: routesInserted,
            incidents: incidentsInserted,
          },
          totals: {
            vehicles: await Vehicle.countDocuments(),
            drivers: await Driver.countDocuments(),
            deliveries: await Delivery.countDocuments(),
            routes: await Route.countDocuments(),
            incidents: await Incident.countDocuments(),
          },
        },
        null,
        2
      )
    );
  } finally {
    await mongoose.disconnect();
  }
};

seedDemoData().catch((err) => {
  console.error(
    '[MOVA Demo Seeder] Failed:',
    err instanceof Error ? err.message : 'Unknown error'
  );
  process.exit(1);
});
