import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import 'dotenv/config';

import app from '../app';
import { connectDB } from '../config/db';
import { User, type UserRole } from '../models/user.model';
import { Delivery } from '../models/delivery.model';
import { Driver } from '../models/driver.model';
import { Vehicle } from '../models/vehicle.model';
import { Route } from '../models/route.model';
import { Incident } from '../models/incident.model';

const RUN_ID = String(Date.now()).slice(-7);
const PREFIX = `REG-${RUN_ID}`;

class SessionClient {
  cookies = new Map<string, string>();
  csrfToken = '';
  baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private captureCookies(res: Response) {
    const raw = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
    for (const entry of raw) {
      const first = entry.split(';')[0];
      const eq = first.indexOf('=');
      if (eq > 0) {
        this.cookies.set(first.slice(0, eq).trim(), first.slice(eq + 1).trim());
      }
    }
  }

  private cookieHeader(): string {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  async req(path: string, options: { method?: string; body?: unknown; skipCsrf?: boolean; csrfOverride?: string } = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const headers: Record<string, string> = {};
    const cookie = this.cookieHeader();
    if (cookie) headers.Cookie = cookie;
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && !options.skipCsrf) {
      headers['X-CSRF-Token'] = options.csrfOverride ?? this.csrfToken;
    }
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    this.captureCookies(res);
    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { raw: text };
    }
    return { status: res.status, json };
  }

  async login(email: string, password: string) {
    const c = await this.req('/api/auth/csrf');
    assert.equal(c.status, 200);
    this.csrfToken = c.json.csrfToken;
    const l = await this.req('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    assert.equal(l.status, 200, `Login failed for ${email}: ${JSON.stringify(l.json)}`);
    if (l.json.csrfToken) this.csrfToken = l.json.csrfToken;
    return l.json;
  }
}

describe('MOVA Operational Logic & Edge-Case Regression Suite', () => {
  let server: http.Server;
  let baseUrl = '';

  const createdIds = {
    users: [] as mongoose.Types.ObjectId[],
    deliveries: [] as mongoose.Types.ObjectId[],
    drivers: [] as mongoose.Types.ObjectId[],
    vehicles: [] as mongoose.Types.ObjectId[],
    routes: [] as mongoose.Types.ObjectId[],
    incidents: [] as mongoose.Types.ObjectId[],
  };

  const creds: Record<UserRole, { email: string; password: string }> = {
    admin: { email: `${PREFIX}-admin@mova.test`, password: 'TestPass!123' },
    dispatcher: { email: `${PREFIX}-disp@mova.test`, password: 'TestPass!123' },
    demo: { email: `${PREFIX}-demo@mova.test`, password: 'TestPass!123' },
    viewer: { email: `${PREFIX}-view@mova.test`, password: 'TestPass!123' },
  };

  let adminClient: SessionClient;
  let dispatcherClient: SessionClient;
  let demoClient: SessionClient;
  let viewerClient: SessionClient;
  let unauthClient: SessionClient;

  before(async () => {
    const connected = await connectDB();
    assert.equal(connected, true, 'Regression tests require MongoDB replica set connection');
    assert.notEqual(
      mongoose.connection.name,
      'mova_demo',
      'SAFETY ABORT: Regression tests must never run against mova_demo'
    );

    const passwordHash = await bcrypt.hash('TestPass!123', 10);
    const createdByRole = new Map<UserRole, mongoose.Types.ObjectId>();
    for (const role of ['admin', 'dispatcher', 'demo', 'viewer'] as UserRole[]) {
      const u = await User.create({
        email: creds[role].email,
        normalizedEmail: creds[role].email.toLowerCase(),
        passwordHash,
        // Create demo/viewer as dispatcher temporarily so /api/auth/login succeeds, then set their target role in DB
        role: role === 'demo' || role === 'viewer' ? 'dispatcher' : role,
        isActive: true,
      });
      const objId = u._id as mongoose.Types.ObjectId;
      createdIds.users.push(objId);
      createdByRole.set(role, objId);
    }

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        assert.ok(addr && typeof addr === 'object');
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    adminClient = new SessionClient(baseUrl);
    dispatcherClient = new SessionClient(baseUrl);
    demoClient = new SessionClient(baseUrl);
    viewerClient = new SessionClient(baseUrl);
    unauthClient = new SessionClient(baseUrl);

    await Promise.all([
      adminClient.login(creds.admin.email, creds.admin.password),
      dispatcherClient.login(creds.dispatcher.email, creds.dispatcher.password),
      demoClient.login(creds.demo.email, creds.demo.password),
      viewerClient.login(creds.viewer.email, creds.viewer.password),
    ]);

    await Promise.all([
      User.findByIdAndUpdate(createdByRole.get('demo'), { role: 'demo' }),
      User.findByIdAndUpdate(createdByRole.get('viewer'), { role: 'viewer' }),
    ]);
  });

  after(async () => {
    if (createdIds.incidents.length) {
      await Incident.deleteMany({ _id: { $in: createdIds.incidents } });
    }
    if (createdIds.routes.length) {
      await Route.deleteMany({ _id: { $in: createdIds.routes } });
    }
    if (createdIds.deliveries.length) {
      await Delivery.deleteMany({ _id: { $in: createdIds.deliveries } });
    }
    if (createdIds.drivers.length) {
      await Driver.deleteMany({ _id: { $in: createdIds.drivers } });
    }
    if (createdIds.vehicles.length) {
      await Vehicle.deleteMany({ _id: { $in: createdIds.vehicles } });
    }
    if (createdIds.users.length) {
      await User.deleteMany({ _id: { $in: createdIds.users } });
    }

    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await mongoose.disconnect();
  });

  async function mkDriver(tag: string) {
    const r = await adminClient.req('/api/drivers', {
      method: 'POST',
      body: {
        name: `${PREFIX}-DRV-${tag}`,
        phone: `+1555${RUN_ID}${tag}`,
        status: 'available',
        vehiclePlate: `${PREFIX}-P-${tag}`,
        currentLocationName: 'Test Hub',
      },
    });
    assert.equal(r.status, 201, `mkDriver failed: ${JSON.stringify(r.json)}`);
    createdIds.drivers.push(new mongoose.Types.ObjectId(r.json._id));
    return r.json;
  }

  async function mkVehicle(tag: string) {
    const r = await adminClient.req('/api/vehicles', {
      method: 'POST',
      body: {
        plateNumber: `${PREFIX}-VEH-${tag}`,
        type: 'Electric Van',
        capacityKg: 800,
        status: 'idle',
      },
    });
    assert.equal(r.status, 201, `mkVehicle failed: ${JSON.stringify(r.json)}`);
    createdIds.vehicles.push(new mongoose.Types.ObjectId(r.json._id));
    return r.json;
  }

  async function mkDelivery(tag: string, etaOffsetMin = 120) {
    const eta = new Date(Date.now() + etaOffsetMin * 60_000).toISOString();
    const r = await adminClient.req('/api/deliveries', {
      method: 'POST',
      body: {
        trackingCode: `${PREFIX}-DLV-${tag}`,
        customerName: `Customer ${tag}`,
        customerPhone: '+15550001111',
        destinationAddress: '100 Test St',
        destinationCity: 'Austin',
        eta,
        packagesCount: 1,
        weightKg: 2.5,
      },
    });
    assert.equal(r.status, 201, `mkDelivery failed: ${JSON.stringify(r.json)}`);
    createdIds.deliveries.push(new mongoose.Types.ObjectId(r.json._id));
    return r.json;
  }

  it('1. Delivery lifecycle: valid/invalid transitions, duplicate cancellation, terminal protection', async () => {
    const d1 = await mkDelivery('D1');

    // Unassigned pending delivery cannot be marked delivered directly via PATCH
    const badDeliver = await adminClient.req(`/api/deliveries/${d1._id}`, {
      method: 'PATCH',
      body: { status: 'delivered' },
    });
    assert.equal(badDeliver.status, 400);

    // Cancel pending delivery
    const cancel1 = await adminClient.req(`/api/deliveries/${d1._id}`, {
      method: 'PATCH',
      body: { status: 'cancelled' },
    });
    assert.equal(cancel1.status, 200);
    assert.equal(cancel1.json.status, 'cancelled');

    // Repeated cancellation rejected (terminal state protected)
    const cancelAgain = await adminClient.req(`/api/deliveries/${d1._id}`, {
      method: 'PATCH',
      body: { status: 'cancelled' },
    });
    assert.equal(cancelAgain.status, 400);

    // Cancelled delivery cannot be dispatched
    const drv = await mkDriver('01');
    const veh = await mkVehicle('01');
    const assignCancelled = await adminClient.req(`/api/deliveries/${d1._id}/assign`, {
      method: 'POST',
      body: { driverId: drv._id, vehicleId: veh._id },
    });
    assert.equal(assignCancelled.status, 400);
  });

  it('2. Route cancellation bug fix: cancelling a delivery on planned & in-progress routes marks stop skipped and handles mixed/all-skipped closure', async () => {
    const drv = await mkDriver('02');
    const veh = await mkVehicle('02');
    const dA = await mkDelivery('R2A');
    const dB = await mkDelivery('R2B');
    const dC = await mkDelivery('R2C');

    const rteRes = await adminClient.req('/api/routes', {
      method: 'POST',
      body: {
        routeCode: `${PREFIX}-RTE-1`,
        driverId: drv._id,
        vehicleId: veh._id,
        deliveryIds: [dA._id, dB._id, dC._id],
      },
    });
    assert.equal(rteRes.status, 201);
    const rte = rteRes.json;
    createdIds.routes.push(new mongoose.Types.ObjectId(rte._id));

    // Cancel dA while route is planned -> stop 1 becomes skipped, route stays planned & startable
    const cancelA = await adminClient.req(`/api/deliveries/${dA._id}`, {
      method: 'PATCH',
      body: { status: 'cancelled' },
    });
    assert.equal(cancelA.status, 200);

    const rteAfterA = await Route.findById(rte._id);
    assert.equal(rteAfterA?.status, 'planned');
    assert.equal(rteAfterA?.stops[0].status, 'skipped');
    assert.equal(rteAfterA?.stops[0].skipReason, 'Delivery cancelled');

    // Reorder remaining pending stops (dC before dB)
    const reorder = await adminClient.req(`/api/routes/${rte._id}/stops/reorder`, {
      method: 'PATCH',
      body: { deliveryIds: [dC._id, dB._id] },
    });
    assert.equal(reorder.status, 200);

    // Start route (succeeds even with skipped stop!)
    const start = await adminClient.req(`/api/routes/${rte._id}/start`, { method: 'PATCH' });
    assert.equal(start.status, 200);
    assert.equal(start.json.status, 'in_progress');

    // Out-of-order completion (dB while dC is earlier pending) rejected with 409
    const outOfOrder = await adminClient.req(`/api/routes/${rte._id}/stops/${dB._id}/complete`, {
      method: 'PATCH',
    });
    assert.equal(outOfOrder.status, 409);

    // Complete dC -> route remains in_progress, resources still claimed
    const completeC = await adminClient.req(`/api/routes/${rte._id}/stops/${dC._id}/complete`, {
      method: 'PATCH',
    });
    assert.equal(completeC.status, 200);
    assert.equal(completeC.json.route.status, 'in_progress');

    const drvMid = await Driver.findById(drv._id);
    assert.equal(drvMid?.status, 'on_delivery');

    // Cancel dB (last remaining pending stop) -> stop skipped, route has 1 completed + 2 skipped -> closes as 'completed', resources released!
    const cancelB = await adminClient.req(`/api/deliveries/${dB._id}`, {
      method: 'PATCH',
      body: { status: 'cancelled' },
    });
    assert.equal(cancelB.status, 200);

    const [rteFinal, drvFinal, vehFinal] = await Promise.all([
      Route.findById(rte._id),
      Driver.findById(drv._id),
      Vehicle.findById(veh._id),
    ]);
    assert.equal(rteFinal?.status, 'completed');
    assert.equal(drvFinal?.status, 'available');
    assert.equal(vehFinal?.status, 'idle');

    // All stops cancelled before start -> route closes as 'cancelled' & releases resources
    const dD = await mkDelivery('R2D');
    const rte2Res = await adminClient.req('/api/routes', {
      method: 'POST',
      body: {
        routeCode: `${PREFIX}-RTE-2`,
        driverId: drv._id,
        vehicleId: veh._id,
        deliveryIds: [dD._id],
      },
    });
    assert.equal(rte2Res.status, 201);
    createdIds.routes.push(new mongoose.Types.ObjectId(rte2Res.json._id));

    const cancelD = await adminClient.req(`/api/deliveries/${dD._id}`, {
      method: 'PATCH',
      body: { status: 'cancelled' },
    });
    assert.equal(cancelD.status, 200);
    const rte2Final = await Route.findById(rte2Res.json._id);
    assert.equal(rte2Final?.status, 'cancelled');
    assert.equal((await Driver.findById(drv._id))?.status, 'available');
  });

  it('3. Incidents & ETA: explicit delay, route scope, multiple incidents, edit, resolve without drift', async () => {
    const drv = await mkDriver('03');
    const veh = await mkVehicle('03');
    const d1 = await mkDelivery('E1', 120);
    const d2 = await mkDelivery('E2', 120);
    const baseEta1 = new Date(d1.eta).getTime();

    const rteRes = await adminClient.req('/api/routes', {
      method: 'POST',
      body: {
        routeCode: `${PREFIX}-RTE-3`,
        driverId: drv._id,
        vehicleId: veh._id,
        deliveryIds: [d1._id, d2._id],
      },
    });
    assert.equal(rteRes.status, 201);
    const rte = rteRes.json;
    createdIds.routes.push(new mongoose.Types.ObjectId(rte._id));

    // Incident 1 on entire route (+30 min)
    const inc1Res = await adminClient.req('/api/incidents', {
      method: 'POST',
      body: {
        routeId: rte._id,
        estimatedDelayMinutes: 30,
        type: 'Traffic Delay',
        severity: 'medium',
        description: `${PREFIX} route delay 30m`,
      },
    });
    assert.equal(inc1Res.status, 201);
    const inc1 = inc1Res.json;
    createdIds.incidents.push(new mongoose.Types.ObjectId(inc1._id));

    const d1AfterInc1 = await Delivery.findById(d1._id);
    assert.equal(d1AfterInc1?.incidentDelayMinutes, 30);
    assert.equal(d1AfterInc1?.status, 'delayed');
    assert.equal(d1AfterInc1?.originalEta?.getTime(), baseEta1);
    assert.equal(d1AfterInc1?.eta.getTime(), baseEta1 + 30 * 60_000);

    // Incident 2 directly on d1 (+15 min) -> total +45 min
    const inc2Res = await adminClient.req('/api/incidents', {
      method: 'POST',
      body: {
        deliveryId: d1._id,
        estimatedDelayMinutes: 15,
        type: 'Address Error',
        severity: 'high',
        description: `${PREFIX} d1 delay 15m`,
      },
    });
    assert.equal(inc2Res.status, 201);
    const inc2 = inc2Res.json;
    createdIds.incidents.push(new mongoose.Types.ObjectId(inc2._id));

    const d1AfterInc2 = await Delivery.findById(d1._id);
    assert.equal(d1AfterInc2?.incidentDelayMinutes, 45);
    assert.equal(d1AfterInc2?.eta.getTime(), baseEta1 + 45 * 60_000);

    // Edit inc2 delay from 15 -> 20 (must NOT drift, must equal 30+20=50)
    const editInc2 = await adminClient.req(`/api/incidents/${inc2._id}`, {
      method: 'PATCH',
      body: { estimatedDelayMinutes: 20 },
    });
    assert.equal(editInc2.status, 200);
    const d1AfterEdit = await Delivery.findById(d1._id);
    assert.equal(d1AfterEdit?.incidentDelayMinutes, 50);
    assert.equal(d1AfterEdit?.eta.getTime(), baseEta1 + 50 * 60_000);

    // Resolve inc1 -> only 30m removed, 20m from inc2 remains!
    const resInc1 = await adminClient.req(`/api/incidents/${inc1._id}/resolve`, {
      method: 'PATCH',
      body: { resolutionNotes: 'Traffic cleared' },
    });
    assert.equal(resInc1.status, 200);
    const d1AfterRes1 = await Delivery.findById(d1._id);
    assert.equal(d1AfterRes1?.incidentDelayMinutes, 20);
    assert.equal(d1AfterRes1?.eta.getTime(), baseEta1 + 20 * 60_000);

    // Resolve inc2 -> 0m remains, ETA restored to baseline, status restored to in_transit
    const resInc2 = await adminClient.req(`/api/incidents/${inc2._id}/resolve`, {
      method: 'PATCH',
      body: { resolutionNotes: 'Address verified' },
    });
    assert.equal(resInc2.status, 200);
    const d1AfterRes2 = await Delivery.findById(d1._id);
    assert.equal(d1AfterRes2?.incidentDelayMinutes, 0);
    assert.equal(d1AfterRes2?.eta.getTime(), baseEta1);
    assert.equal(d1AfterRes2?.status, 'in_transit');

    // Resolved incident cannot be edited
    const editResolved = await adminClient.req(`/api/incidents/${inc2._id}`, {
      method: 'PATCH',
      body: { severity: 'low' },
    });
    assert.equal(editResolved.status, 400);

    // Cancel route to clean up resources
    const cancelRte = await adminClient.req(`/api/routes/${rte._id}/cancel`, {
      method: 'PATCH',
      body: { reason: 'Test cleanup' },
    });
    assert.equal(cancelRte.status, 200);
    assert.equal((await Driver.findById(drv._id))?.status, 'available');
  });

  it('4. Concurrent dispatch & fleet deactivation protection', async () => {
    const drv = await mkDriver('04');
    const veh = await mkVehicle('04');
    const d1 = await mkDelivery('C1');
    const d2 = await mkDelivery('C2');

    // Concurrent dispatch of two different deliveries to the same driver & vehicle
    const [r1, r2] = await Promise.all([
      adminClient.req(`/api/deliveries/${d1._id}/assign`, {
        method: 'POST',
        body: { driverId: drv._id, vehicleId: veh._id },
      }),
      adminClient.req(`/api/deliveries/${d2._id}/assign`, {
        method: 'POST',
        body: { driverId: drv._id, vehicleId: veh._id },
      }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [200, 409], `Expected one 200 and one 409, got ${statuses}`);

    const winnerId = r1.status === 200 ? d1._id : d2._id;

    // Cannot deactivate assigned driver or vehicle
    const deactDrv = await adminClient.req(`/api/drivers/${drv._id}/deactivate`, { method: 'PATCH' });
    assert.equal(deactDrv.status, 409);
    const deactVeh = await adminClient.req(`/api/vehicles/${veh._id}/deactivate`, { method: 'PATCH' });
    assert.equal(deactVeh.status, 409);

    // Cannot manually mark assigned driver available or assigned vehicle idle
    const manualDrv = await adminClient.req(`/api/drivers/${drv._id}`, {
      method: 'PATCH',
      body: { status: 'available' },
    });
    assert.equal(manualDrv.status, 409);
    const manualVeh = await adminClient.req(`/api/vehicles/${veh._id}`, {
      method: 'PATCH',
      body: { status: 'idle' },
    });
    assert.equal(manualVeh.status, 409);

    // Unassign releases resources; then deactivation succeeds
    const unassign = await adminClient.req(`/api/deliveries/${winnerId}/unassign`, { method: 'POST' });
    assert.equal(unassign.status, 200);
    const deactDrvOk = await adminClient.req(`/api/drivers/${drv._id}/deactivate`, { method: 'PATCH' });
    assert.equal(deactDrvOk.status, 200);
  });

  it('5. RBAC, CSRF, and Analytics contract verification', async () => {
    // Unauthenticated rejected 401
    const unauth = await unauthClient.req('/api/deliveries');
    assert.equal(unauth.status, 401);

    // Viewer mutation rejected 403
    const viewerMut = await viewerClient.req('/api/deliveries', {
      method: 'POST',
      body: { trackingCode: `${PREFIX}-VIEW-NO` },
    });
    assert.equal(viewerMut.status, 403);

    // Dispatcher blocked from driver/vehicle master data & user management (403)
    const dispDriver = await dispatcherClient.req('/api/drivers', {
      method: 'POST',
      body: {
        name: 'No',
        phone: '+15559999999',
        vehiclePlate: 'NO',
        currentLocationName: 'Hub',
      },
    });
    assert.equal(dispDriver.status, 403);
    const dispUsers = await dispatcherClient.req('/api/users');
    assert.equal(dispUsers.status, 403);

    // Demo blocked from /api/users (403)
    const demoUsers = await demoClient.req('/api/users');
    assert.equal(demoUsers.status, 403);

    // Admin allowed /api/users (200)
    const adminUsers = await adminClient.req('/api/users');
    assert.equal(adminUsers.status, 200);

    // Invalid CSRF rejected 403
    const badCsrf = await adminClient.req('/api/deliveries', {
      method: 'POST',
      csrfOverride: 'invalid-csrf-token',
      body: {},
    });
    assert.equal(badCsrf.status, 403);

    // Analytics returns new route/stop/incident fields cleanly
    const ana = await adminClient.req('/api/analytics?range=30d');
    assert.equal(ana.status, 200);
    assert.equal(typeof ana.json.routes.byStatus.cancelled, 'number');
    assert.equal(typeof ana.json.routes.skippedStops, 'number');
    assert.equal(typeof ana.json.routes.eligibleStops, 'number');
    assert.equal(typeof ana.json.incidents.openDelayMinutes, 'number');
    assert.equal(typeof ana.json.deliveries.incidentDelayedCount, 'number');
  });
});
