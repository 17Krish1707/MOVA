import React, { useState, useEffect, useMemo } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { OverviewView } from './components/dashboard/OverviewView';
import { DeliveriesTable } from './components/dashboard/DeliveriesTable';
import { DriverStatus } from './components/dashboard/DriverStatus';
import { VehiclesView } from './components/dashboard/VehiclesView';
import { RoutesView } from './components/dashboard/RoutesView';
import { IncidentsView } from './components/dashboard/IncidentsView';
import { DeliveryDetailsModal } from './components/dashboard/DeliveryDetailsModal';
import { CreateDeliveryModal } from './components/dashboard/CreateDeliveryModal';
import { EditDeliveryModal } from './components/dashboard/EditDeliveryModal';
import { DeleteConfirmationDialog } from './components/dashboard/DeleteConfirmationDialog';
import { DriverFormModal } from './components/dashboard/DriverFormModal';
import { DriverDetailsModal } from './components/dashboard/DriverDetailsModal';
import { VehicleFormModal } from './components/dashboard/VehicleFormModal';
import { VehicleDetailsModal } from './components/dashboard/VehicleDetailsModal';
import { DispatchModal } from './components/dashboard/DispatchModal';
import { IncidentFormModal } from './components/dashboard/IncidentFormModal';
import { IncidentDetailsModal } from './components/dashboard/IncidentDetailsModal';
import { RouteCreateModal } from './components/dashboard/RouteCreateModal';
import { RouteDetailsModal } from './components/dashboard/RouteDetailsModal';
import { AnalyticsView } from './components/dashboard/AnalyticsView';
import { NotificationToast, type ToastMessage } from './components/common/NotificationToast';
import { LandingPage } from './components/landing/LandingPage';
import { LoginPage } from './components/auth/LoginPage';
import { setUnauthorizedHandler } from './api/client';
import {
  getCurrentUser,
  loginDemoUser,
  loginUser,
  logoutUser,
  type AuthUser,
} from './api/authApi';

import { 
  getDeliveries, 
  createDelivery, 
  updateDelivery, 
  deleteDelivery,
  assignDelivery,
  unassignDelivery,
  getDrivers,
  createDriver,
  updateDriver,
  deactivateDriver,
  getVehicles,
  createVehicle,
  updateVehicle,
  deactivateVehicle,
  getIncidents,
  createIncident,
  updateIncident,
  resolveIncident,
  getRoutes,
  createRoute,
  reorderRouteStops,
  startRoute,
  completeRouteStop,
  skipRouteStop,
  cancelRoute,
  getOperationalAnalytics,
} from './api';
import type {
  AssignDeliveryInput,
  CreateDeliveryInput,
  UpdateDeliveryInput,
} from './api/deliveryApi';
import type { CreateDriverInput, UpdateDriverInput } from './api/driverApi';
import type { CreateVehicleInput, UpdateVehicleInput } from './api/vehicleApi';
import type { CreateIncidentInput, UpdateIncidentInput } from './api/incidentApi';
import type { CreateRouteInput } from './api/routeApi';
import type { AnalyticsRange, OperationalAnalytics } from './api/analyticsApi';
import type { 
  NavigationTab, 
  Delivery, 
  DeliveryStatus,
  Driver, 
  Vehicle, 
  Route, 
  Incident, 
  DashboardStats 
} from './types/dashboard';

type AppRoute = '/' | '/workspace' | '/staff';

const normalizeRoute = (pathname: string): AppRoute => {
  if (pathname === '/workspace' || pathname.startsWith('/workspace/')) {
    return '/workspace';
  }
  if (pathname === '/staff' || pathname.startsWith('/staff/')) {
    return '/staff';
  }
  return '/';
};

export const App: React.FC = () => {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() =>
    normalizeRoute(window.location.pathname)
  );
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [isEnteringWorkspace, setIsEnteringWorkspace] = useState(false);
  const [demoEntryError, setDemoEntryError] = useState<string | null>(null);

  const navigateTo = (route: AppRoute) => {
    if (window.location.pathname !== route) {
      window.history.pushState({}, '', route);
    }
    setCurrentRoute(route);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  useEffect(() => {
    const handlePopState = () => {
      setCurrentRoute(normalizeRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Navigation & UI state
  const [activeTab, setActiveTab] = useState<NavigationTab>('overview');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  // Delivery data state
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Interactive modal management states
  const [selectedDelivery, setSelectedDelivery] = useState<Delivery | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [editingDelivery, setEditingDelivery] = useState<Delivery | null>(null);
  const [deletingDelivery, setDeletingDelivery] = useState<Delivery | null>(null);
  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState<boolean>(false);
  const [dispatchTargetDelivery, setDispatchTargetDelivery] = useState<Delivery | null>(null);
  const [isDispatching, setIsDispatching] = useState<boolean>(false);
  const [dispatchError, setDispatchError] = useState<string | null>(null);

  // Mutation UX state (submitting, error, toast feedback)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Driver data state (MongoDB-backed)
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [isDriversLoading, setIsDriversLoading] = useState<boolean>(true);
  const [driversError, setDriversError] = useState<string | null>(null);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [isDriverFormOpen, setIsDriverFormOpen] = useState<boolean>(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [isDriverSubmitting, setIsDriverSubmitting] = useState<boolean>(false);
  const [driverMutationError, setDriverMutationError] = useState<string | null>(null);
  const [togglingDriverId, setTogglingDriverId] = useState<string | null>(null);

  // Vehicle data state (MongoDB-backed)
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isVehiclesLoading, setIsVehiclesLoading] = useState<boolean>(true);
  const [vehiclesError, setVehiclesError] = useState<string | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [isVehicleFormOpen, setIsVehicleFormOpen] = useState<boolean>(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [isVehicleSubmitting, setIsVehicleSubmitting] = useState<boolean>(false);
  const [vehicleMutationError, setVehicleMutationError] = useState<string | null>(null);
  const [togglingVehicleId, setTogglingVehicleId] = useState<string | null>(null);

  // Incident data state (MongoDB-backed)
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [isIncidentsLoading, setIsIncidentsLoading] = useState<boolean>(true);
  const [incidentsError, setIncidentsError] = useState<string | null>(null);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [isIncidentFormOpen, setIsIncidentFormOpen] = useState<boolean>(false);
  const [editingIncident, setEditingIncident] = useState<Incident | null>(null);
  const [isIncidentSubmitting, setIsIncidentSubmitting] = useState<boolean>(false);
  const [incidentMutationError, setIncidentMutationError] = useState<string | null>(null);
  const [resolvingIncidentId, setResolvingIncidentId] = useState<string | null>(null);

  // Route data state (MongoDB-backed)
  const [routes, setRoutes] = useState<Route[]>([]);
  const [isRoutesLoading, setIsRoutesLoading] = useState<boolean>(true);
  const [routesError, setRoutesError] = useState<string | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [isRouteCreateOpen, setIsRouteCreateOpen] = useState<boolean>(false);
  const [isRouteSubmitting, setIsRouteSubmitting] = useState<boolean>(false);
  const [routeMutationError, setRouteMutationError] = useState<string | null>(null);

  // Operational Analytics state
  const [analytics, setAnalytics] = useState<OperationalAnalytics | null>(null);
  const [analyticsRange, setAnalyticsRange] = useState<AnalyticsRange>('30d');
  const [isAnalyticsLoading, setIsAnalyticsLoading] = useState<boolean>(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  // Initial fetch of delivery manifests from the backend API
  const fetchDeliveries = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getDeliveries();
      setDeliveries(data);
    } catch (err: unknown) {
      console.error('Failed to fetch deliveries:', err);
      const message = err instanceof Error ? err.message : 'Failed to connect to the dispatch server.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const checkSession = async () => {
      try {
        const user = await getCurrentUser();
        if (active) {
          setAuthUser(user);
        }
      } catch {
        if (active) {
          setAuthUser(null);
        }
      } finally {
        if (active) {
          setIsAuthChecking(false);
        }
      }
    };
    void checkSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthUser(null);
      setAuthNotice('Your session has expired. Please enter the workspace or sign in again.');
      if (normalizeRoute(window.location.pathname) === '/workspace') {
        window.history.replaceState({}, '', '/');
        setCurrentRoute('/');
      }
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const handleLogin = async (email: string, password: string) => {
    const user = await loginUser(email, password);
    setAuthNotice(null);
    setDemoEntryError(null);
    setAuthUser(user);
    navigateTo('/workspace');
  };

  const handleExploreWorkspace = async () => {
    setDemoEntryError(null);
    setAuthNotice(null);

    if (authUser) {
      navigateTo('/workspace');
      return;
    }

    try {
      setIsEnteringWorkspace(true);
      try {
        const existingUser = await getCurrentUser();
        setAuthUser(existingUser);
        navigateTo('/workspace');
        return;
      } catch {
        // No active session yet; proceed to create demo session
      }

      const demoUser = await loginDemoUser();
      setAuthUser(demoUser);
      navigateTo('/workspace');
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to open the interactive workspace right now. Please try again shortly.';
      setDemoEntryError(message);
    } finally {
      setIsEnteringWorkspace(false);
    }
  };

  const handleLogout = async () => {
    const wasStaff = authUser?.role === 'admin' || authUser?.role === 'dispatcher';
    await logoutUser();
    setAuthUser(null);
    setAuthNotice(null);
    setDemoEntryError(null);
    setActiveTab('overview');
    navigateTo(wasStaff ? '/staff' : '/');
  };

  useEffect(() => {
    if (authUser) {
      fetchDeliveries();
    }
  }, [authUser]);

  const fetchDrivers = async () => {
    try {
      setIsDriversLoading(true);
      setDriversError(null);
      const data = await getDrivers();
      setDrivers(data);
    } catch (err: unknown) {
      console.error('Failed to fetch drivers:', err);
      const message = err instanceof Error ? err.message : 'Failed to load drivers from server.';
      setDriversError(message);
    } finally {
      setIsDriversLoading(false);
    }
  };

  useEffect(() => {
    if (authUser) {
      fetchDrivers();
    }
  }, [authUser]);

  const fetchVehicles = async () => {
    try {
      setIsVehiclesLoading(true);
      setVehiclesError(null);
      const data = await getVehicles();
      setVehicles(data);
    } catch (err: unknown) {
      console.error('Failed to fetch vehicles:', err);
      const message = err instanceof Error ? err.message : 'Failed to load vehicles from server.';
      setVehiclesError(message);
    } finally {
      setIsVehiclesLoading(false);
    }
  };

  useEffect(() => {
    if (authUser) {
      fetchVehicles();
    }
  }, [authUser]);

  const fetchIncidents = async () => {
    try {
      setIsIncidentsLoading(true);
      setIncidentsError(null);
      const data = await getIncidents();
      setIncidents(data);
    } catch (err: unknown) {
      console.error('Failed to fetch incidents:', err);
      const message = err instanceof Error ? err.message : 'Failed to load incidents from server.';
      setIncidentsError(message);
    } finally {
      setIsIncidentsLoading(false);
    }
  };

  useEffect(() => {
    if (authUser) {
      fetchIncidents();
    }
  }, [authUser]);

  const fetchRoutes = async () => {
    try {
      setIsRoutesLoading(true);
      setRoutesError(null);
      const data = await getRoutes();
      setRoutes(data);
    } catch (err: unknown) {
      console.error('Failed to fetch routes:', err);
      const message = err instanceof Error ? err.message : 'Failed to load routes from server.';
      setRoutesError(message);
    } finally {
      setIsRoutesLoading(false);
    }
  };

  useEffect(() => {
    if (authUser) {
      fetchRoutes();
    }
  }, [authUser]);

  const fetchAnalytics = async (range: AnalyticsRange = analyticsRange) => {
    try {
      setIsAnalyticsLoading(true);
      setAnalyticsError(null);
      const data = await getOperationalAnalytics(range);
      setAnalytics(data);
    } catch (err: unknown) {
      console.error('Failed to fetch analytics:', err);
      const message =
        err instanceof Error ? err.message : 'Failed to load operational analytics.';
      setAnalyticsError(message);
    } finally {
      setIsAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    if (authUser && activeTab === 'analytics') {
      fetchAnalytics(analyticsRange);
    }
  }, [authUser, activeTab, analyticsRange]);

  // Derive dynamic dashboard statistics directly from deliveries
  const stats = useMemo<DashboardStats>(() => {
    let pendingDeliveries = 0;
    let inTransitDeliveries = 0;
    let delayedDeliveries = 0;
    let deliveredDeliveries = 0;
    let cancelledDeliveries = 0;

    for (const delivery of deliveries) {
      switch (delivery.status) {
        case 'pending':
          pendingDeliveries += 1;
          break;
        case 'in_transit':
          inTransitDeliveries += 1;
          break;
        case 'delayed':
          delayedDeliveries += 1;
          break;
        case 'delivered':
          deliveredDeliveries += 1;
          break;
        case 'cancelled':
          cancelledDeliveries += 1;
          break;
      }
    }

    const activeDeliveries = inTransitDeliveries + delayedDeliveries;
    const totalNonCancelled = deliveries.length - cancelledDeliveries;
    const completionRate =
      totalNonCancelled > 0
        ? Math.round((deliveredDeliveries / totalNonCancelled) * 100)
        : 0;

    return {
      activeDeliveries,
      pendingDeliveries,
      delayedDeliveries,
      deliveredDeliveries,
      totalNonCancelled,
      completionRate,
    };
  }, [deliveries]);

  // MUTATION 1: CREATE DELIVERY
  const handleCreateDelivery = async (input: CreateDeliveryInput | UpdateDeliveryInput) => {
    try {
      setIsSubmitting(true);
      setMutationError(null);

      // Call authoritative backend POST /api/deliveries endpoint
      const created = await createDelivery(input as CreateDeliveryInput);

      // Immutable React state update: prepend newly created document from MongoDB
      setDeliveries((prev) => [created, ...prev]);

      setIsCreateModalOpen(false);
      setToast({
        type: 'success',
        title: 'Dispatch Order Created',
        message: `Manifest ${created.trackingCode} registered and synced to MongoDB.`,
      });
    } catch (err: unknown) {
      console.error('Create delivery error:', err);
      const message = err instanceof Error ? err.message : 'Failed to create delivery order.';
      setMutationError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // MUTATION 2: EDIT DELIVERY (PARTIAL/FULL VIA PATCH)
  const handleUpdateDelivery = async (input: CreateDeliveryInput | UpdateDeliveryInput) => {
    if (!editingDelivery) return;

    try {
      setIsSubmitting(true);
      setMutationError(null);

      // Call authoritative backend PATCH /api/deliveries/:id endpoint
      const updated = await updateDelivery(editingDelivery.id, input);

      // Immutable React state update: replace matching delivery in array
      setDeliveries((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );

      // Keep slide-over manifest synchronized if open
      if (selectedDelivery && selectedDelivery.id === updated.id) {
        setSelectedDelivery(updated);
      }

      if (updated.status === 'delivered' || updated.status === 'cancelled') {
        void Promise.all([fetchDrivers(), fetchVehicles(), fetchRoutes()]);
      }

      setEditingDelivery(null);
      setToast({
        type: 'success',
        title: 'Delivery Manifest Updated',
        message: `Order ${updated.trackingCode} updated in MongoDB.`,
      });
    } catch (err: unknown) {
      console.error('Update delivery error:', err);
      const message = err instanceof Error ? err.message : 'Failed to update delivery.';
      setMutationError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // MUTATION 3: DELIVERY STATUS CHANGE (PATCH ONLY STATUS)
  const handleStatusChange = async (id: string, newStatus: DeliveryStatus): Promise<void> => {
    // Call PATCH /api/deliveries/:id with status payload only
    const updated = await updateDelivery(id, { status: newStatus });

    // Immutable React state update
    setDeliveries((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );

    // Keep active manifest synchronized
    if (selectedDelivery && selectedDelivery.id === updated.id) {
      setSelectedDelivery(updated);
    }

    if (updated.status === 'delivered' || updated.status === 'cancelled') {
      void Promise.all([fetchDrivers(), fetchVehicles(), fetchRoutes()]);
    }

    setToast({
      type: 'success',
      title: 'Status Synchronized',
      message: `Manifest ${updated.trackingCode} is now "${newStatus.replace('_', ' ')}".`,
    });
  };

  // MUTATION 4: DELETE DELIVERY (WITH CONFIRMATION DIALOG)
  const handleDeleteDelivery = async () => {
    if (!deletingDelivery) return;

    try {
      setIsSubmitting(true);
      setMutationError(null);

      // Call backend DELETE /api/deliveries/:id endpoint
      await deleteDelivery(deletingDelivery.id);

      // Immutable React state update: filter out the deleted item
      setDeliveries((prev) => prev.filter((item) => item.id !== deletingDelivery.id));

      // Close details panel if the deleted item was currently open
      if (selectedDelivery && selectedDelivery.id === deletingDelivery.id) {
        setSelectedDelivery(null);
      }

      const deletedCode = deletingDelivery.trackingCode;
      setDeletingDelivery(null);
      void Promise.all([fetchDrivers(), fetchVehicles()]);
      setToast({
        type: 'success',
        title: 'Delivery Deleted',
        message: `Order ${deletedCode} permanently removed from MongoDB.`,
      });
    } catch (err: unknown) {
      console.error('Delete delivery error:', err);
      const message = err instanceof Error ? err.message : 'Failed to delete delivery.';
      setMutationError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // MUTATION 5: DISPATCH ASSIGN & UNASSIGN
  const handleAssignDelivery = async (deliveryId: string, data: AssignDeliveryInput) => {
    try {
      setIsDispatching(true);
      setDispatchError(null);

      const { delivery, driver, vehicle } = await assignDelivery(deliveryId, data);

      setDeliveries((prev) => prev.map((item) => (item.id === delivery.id ? delivery : item)));
      setDrivers((prev) => prev.map((d) => (d.id === driver.id ? driver : d)));
      setVehicles((prev) => prev.map((v) => (v.id === vehicle.id ? vehicle : v)));

      if (selectedDelivery && selectedDelivery.id === delivery.id) {
        setSelectedDelivery(delivery);
      }

      setIsDispatchModalOpen(false);
      setDispatchTargetDelivery(null);
      setToast({
        type: 'success',
        title: 'Dispatch Assigned',
        message: `${delivery.trackingCode} assigned to ${driver.name} (${vehicle.plateNumber}).`,
      });
    } catch (err: unknown) {
      console.error('Assign delivery error:', err);
      const message = err instanceof Error ? err.message : 'Failed to assign dispatch.';
      setDispatchError(message);
    } finally {
      setIsDispatching(false);
    }
  };

  const handleUnassignDelivery = async (deliveryId: string): Promise<void> => {
    const { delivery } = await unassignDelivery(deliveryId);

    setDeliveries((prev) => prev.map((item) => (item.id === delivery.id ? delivery : item)));
    if (selectedDelivery && selectedDelivery.id === delivery.id) {
      setSelectedDelivery(delivery);
    }

    await Promise.all([fetchDrivers(), fetchVehicles()]);

    setToast({
      type: 'success',
      title: 'Dispatch Unassigned',
      message: `${delivery.trackingCode} returned to pending dispatch; driver and vehicle released.`,
    });
  };

  // DRIVER MUTATIONS
  const handleSaveDriver = async (input: CreateDriverInput | UpdateDriverInput) => {
    try {
      setIsDriverSubmitting(true);
      setDriverMutationError(null);

      if (editingDriver) {
        const updated = await updateDriver(editingDriver.id, input as UpdateDriverInput);
        setDrivers((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
        if (selectedDriver && selectedDriver.id === updated.id) {
          setSelectedDriver(updated);
        }
        setEditingDriver(null);
        setIsDriverFormOpen(false);
        setToast({
          type: 'success',
          title: 'Driver Updated',
          message: `${updated.name} profile updated in MongoDB.`,
        });
      } else {
        const created = await createDriver(input as CreateDriverInput);
        setDrivers((prev) => [created, ...prev]);
        setIsDriverFormOpen(false);
        setToast({
          type: 'success',
          title: 'Driver Registered',
          message: `${created.name} added to fleet in MongoDB.`,
        });
      }
    } catch (err: unknown) {
      console.error('Save driver error:', err);
      const message = err instanceof Error ? err.message : 'Failed to save driver.';
      setDriverMutationError(message);
    } finally {
      setIsDriverSubmitting(false);
    }
  };

  const handleToggleDriverActive = async (driver: Driver) => {
    try {
      setTogglingDriverId(driver.id);
      const updated = driver.isActive
        ? await deactivateDriver(driver.id)
        : await updateDriver(driver.id, { isActive: true, status: 'available' });

      setDrivers((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      if (selectedDriver && selectedDriver.id === updated.id) {
        setSelectedDriver(updated);
      }

      setToast({
        type: 'success',
        title: updated.isActive ? 'Driver Activated' : 'Driver Deactivated',
        message: `${updated.name} is now ${updated.isActive ? 'active' : 'inactive (offline)'}.`,
      });
    } catch (err: unknown) {
      console.error('Toggle driver active error:', err);
      const message = err instanceof Error ? err.message : 'Failed to update driver status.';
      setToast({
        type: 'error',
        title: 'Driver Update Failed',
        message,
      });
    } finally {
      setTogglingDriverId(null);
    }
  };

  // VEHICLE MUTATIONS
  const handleSaveVehicle = async (input: CreateVehicleInput | UpdateVehicleInput) => {
    try {
      setIsVehicleSubmitting(true);
      setVehicleMutationError(null);

      if (editingVehicle) {
        const updated = await updateVehicle(editingVehicle.id, input as UpdateVehicleInput);
        setVehicles((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
        if (selectedVehicle && selectedVehicle.id === updated.id) {
          setSelectedVehicle(updated);
        }
        setEditingVehicle(null);
        setIsVehicleFormOpen(false);
        setToast({
          type: 'success',
          title: 'Vehicle Updated',
          message: `Vehicle ${updated.plateNumber} updated in MongoDB.`,
        });
      } else {
        const created = await createVehicle(input as CreateVehicleInput);
        setVehicles((prev) => [created, ...prev]);
        setIsVehicleFormOpen(false);
        setToast({
          type: 'success',
          title: 'Vehicle Registered',
          message: `Vehicle ${created.plateNumber} added to fleet in MongoDB.`,
        });
      }
    } catch (err: unknown) {
      console.error('Save vehicle error:', err);
      const message = err instanceof Error ? err.message : 'Failed to save vehicle.';
      setVehicleMutationError(message);
    } finally {
      setIsVehicleSubmitting(false);
    }
  };

  const handleToggleVehicleActive = async (vehicle: Vehicle) => {
    try {
      setTogglingVehicleId(vehicle.id);
      const updated = vehicle.isActive
        ? await deactivateVehicle(vehicle.id)
        : await updateVehicle(vehicle.id, { isActive: true, status: 'active' });

      setVehicles((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
      if (selectedVehicle && selectedVehicle.id === updated.id) {
        setSelectedVehicle(updated);
      }

      setToast({
        type: 'success',
        title: updated.isActive ? 'Vehicle Activated' : 'Vehicle Deactivated',
        message: `${updated.plateNumber} is now ${updated.isActive ? 'in service' : 'deactivated (idle)'}.`,
      });
    } catch (err: unknown) {
      console.error('Toggle vehicle active error:', err);
      const message = err instanceof Error ? err.message : 'Failed to update vehicle status.';
      setToast({
        type: 'error',
        title: 'Vehicle Update Failed',
        message,
      });
    } finally {
      setTogglingVehicleId(null);
    }
  };

  // ROUTE MUTATIONS
  const handleCreateRoute = async (input: CreateRouteInput) => {
    try {
      setIsRouteSubmitting(true);
      setRouteMutationError(null);
      const created = await createRoute(input);
      setIsRouteCreateOpen(false);
      await Promise.all([
        fetchRoutes(),
        fetchDeliveries(),
        fetchDrivers(),
        fetchVehicles(),
      ]);
      setToast({
        type: 'success',
        title: 'Route Created & Dispatched',
        message: `Route ${created.routeCode} created with ${created.totalStops} stop(s).`,
      });
    } catch (err: unknown) {
      console.error('Create route error:', err);
      const message = err instanceof Error ? err.message : 'Failed to create route.';
      setRouteMutationError(message);
    } finally {
      setIsRouteSubmitting(false);
    }
  };

  const handleReorderRouteStops = async (routeId: string, deliveryIds: string[]) => {
    try {
      setIsRouteSubmitting(true);
      setRouteMutationError(null);
      const updated = await reorderRouteStops(routeId, deliveryIds);
      setRoutes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      if (selectedRoute && selectedRoute.id === updated.id) {
        setSelectedRoute(updated);
      }
      setToast({
        type: 'success',
        title: 'Stop Order Saved',
        message: `Route ${updated.routeCode} stops reordered.`,
      });
    } catch (err: unknown) {
      console.error('Reorder stops error:', err);
      const message = err instanceof Error ? err.message : 'Failed to reorder stops.';
      setRouteMutationError(message);
    } finally {
      setIsRouteSubmitting(false);
    }
  };

  const handleStartRoute = async (routeId: string) => {
    try {
      setIsRouteSubmitting(true);
      setRouteMutationError(null);
      const started = await startRoute(routeId);
      setRoutes((prev) => prev.map((r) => (r.id === started.id ? started : r)));
      if (selectedRoute && selectedRoute.id === started.id) {
        setSelectedRoute(started);
      }
      setToast({
        type: 'success',
        title: 'Route Started',
        message: `Route ${started.routeCode} is now in progress.`,
      });
    } catch (err: unknown) {
      console.error('Start route error:', err);
      const message = err instanceof Error ? err.message : 'Failed to start route.';
      setRouteMutationError(message);
    } finally {
      setIsRouteSubmitting(false);
    }
  };

  const handleCompleteRouteStop = async (routeId: string, deliveryId: string) => {
    try {
      setIsRouteSubmitting(true);
      setRouteMutationError(null);
      const { route, delivery } = await completeRouteStop(routeId, deliveryId);
      setRoutes((prev) => prev.map((r) => (r.id === route.id ? route : r)));
      setDeliveries((prev) => prev.map((d) => (d.id === delivery.id ? delivery : d)));
      if (selectedRoute && selectedRoute.id === route.id) {
        setSelectedRoute(route);
      }
      if (selectedDelivery && selectedDelivery.id === delivery.id) {
        setSelectedDelivery(delivery);
      }
      void Promise.all([fetchDrivers(), fetchVehicles()]);
      setToast({
        type: 'success',
        title: route.status === 'completed' ? 'Route Completed' : 'Stop Completed',
        message:
          route.status === 'completed'
            ? `All stops on ${route.routeCode} delivered.`
            : `${delivery.trackingCode} marked delivered.`,
      });
    } catch (err: unknown) {
      console.error('Complete stop error:', err);
      const message = err instanceof Error ? err.message : 'Failed to complete stop.';
      setRouteMutationError(message);
    } finally {
      setIsRouteSubmitting(false);
    }
  };

  const handleSkipRouteStop = async (routeId: string, deliveryId: string, reason?: string) => {
    try {
      setIsRouteSubmitting(true);
      setRouteMutationError(null);
      const { route, delivery } = await skipRouteStop(routeId, deliveryId, reason);
      setRoutes((prev) => prev.map((r) => (r.id === route.id ? route : r)));
      if (delivery) {
        setDeliveries((prev) => prev.map((d) => (d.id === delivery.id ? delivery : d)));
        if (selectedDelivery && selectedDelivery.id === delivery.id) {
          setSelectedDelivery(delivery);
        }
      }
      if (selectedRoute && selectedRoute.id === route.id) {
        setSelectedRoute(route);
      }
      void Promise.all([fetchDrivers(), fetchVehicles()]);
      setToast({
        type: 'success',
        title: 'Stop Skipped',
        message: `Stop on ${route.routeCode} marked skipped.`,
      });
    } catch (err: unknown) {
      console.error('Skip stop error:', err);
      const message = err instanceof Error ? err.message : 'Failed to skip stop.';
      setRouteMutationError(message);
    } finally {
      setIsRouteSubmitting(false);
    }
  };

  const handleCancelRoute = async (routeId: string, reason?: string) => {
    try {
      setIsRouteSubmitting(true);
      setRouteMutationError(null);
      const cancelled = await cancelRoute(routeId, reason);
      setRoutes((prev) => prev.map((r) => (r.id === cancelled.id ? cancelled : r)));
      if (selectedRoute && selectedRoute.id === cancelled.id) {
        setSelectedRoute(cancelled);
      }
      void Promise.all([fetchDeliveries(), fetchDrivers(), fetchVehicles()]);
      setToast({
        type: 'success',
        title: 'Route Cancelled',
        message: `Route ${cancelled.routeCode} cancelled and resources released.`,
      });
    } catch (err: unknown) {
      console.error('Cancel route error:', err);
      const message = err instanceof Error ? err.message : 'Failed to cancel route.';
      setRouteMutationError(message);
    } finally {
      setIsRouteSubmitting(false);
    }
  };

  // INCIDENT MUTATIONS
  const handleSaveIncident = async (input: CreateIncidentInput | UpdateIncidentInput) => {
    try {
      setIsIncidentSubmitting(true);
      setIncidentMutationError(null);

      if (editingIncident) {
        const updated = await updateIncident(editingIncident.id, input as UpdateIncidentInput);
        setIncidents((prev) => prev.map((inc) => (inc.id === updated.id ? updated : inc)));
        if (selectedIncident && selectedIncident.id === updated.id) {
          setSelectedIncident(updated);
        }
        setEditingIncident(null);
        setIsIncidentFormOpen(false);
        void fetchDeliveries();
        setToast({
          type: 'success',
          title: 'Incident Updated',
          message: `Incident report updated in MongoDB.`,
        });
      } else {
        const created = await createIncident(input as CreateIncidentInput);
        setIncidents((prev) => [created, ...prev]);
        setIsIncidentFormOpen(false);
        void fetchDeliveries();
        setToast({
          type: 'success',
          title: 'Incident Reported',
          message: `${created.type} logged to MongoDB.`,
        });
      }
    } catch (err: unknown) {
      console.error('Save incident error:', err);
      const message = err instanceof Error ? err.message : 'Failed to save incident.';
      setIncidentMutationError(message);
    } finally {
      setIsIncidentSubmitting(false);
    }
  };

  const handleResolveIncident = async (id: string, resolutionNotes?: string) => {
    try {
      setResolvingIncidentId(id);
      const resolved = await resolveIncident(
        id,
        resolutionNotes ? { resolutionNotes } : undefined
      );
      setIncidents((prev) => prev.map((inc) => (inc.id === resolved.id ? resolved : inc)));
      if (selectedIncident && selectedIncident.id === resolved.id) {
        setSelectedIncident(resolved);
      }
      void fetchDeliveries();
      setToast({
        type: 'success',
        title: 'Incident Resolved',
        message: `${resolved.type} marked as resolved.`,
      });
    } catch (err: unknown) {
      console.error('Resolve incident error:', err);
      const message = err instanceof Error ? err.message : 'Failed to resolve incident.';
      setToast({
        type: 'error',
        title: 'Resolution Failed',
        message,
      });
    } finally {
      setResolvingIncidentId(null);
    }
  };

  if (currentRoute === '/') {
    return (
      <LandingPage
        onExploreWorkspace={handleExploreWorkspace}
        onNavigateStaff={() => {
          setDemoEntryError(null);
          navigateTo('/staff');
        }}
        isEnteringWorkspace={isEnteringWorkspace}
        entryError={demoEntryError}
        sessionNotice={authNotice}
        hasActiveSession={authUser !== null}
      />
    );
  }

  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-slate-700 border-t-sky-500 animate-spin" />
          <p className="text-xs font-medium text-slate-400">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (currentRoute === '/staff') {
    if (authUser) {
      return (
        <LandingPage
          onExploreWorkspace={handleExploreWorkspace}
          onNavigateStaff={() => navigateTo('/workspace')}
          isEnteringWorkspace={isEnteringWorkspace}
          entryError={demoEntryError}
          sessionNotice={authNotice}
          hasActiveSession
        />
      );
    }

    return (
      <LoginPage
        onLogin={handleLogin}
        onBackHome={() => navigateTo('/')}
        notice={authNotice}
      />
    );
  }

  if (!authUser) {
    return (
      <LandingPage
        onExploreWorkspace={handleExploreWorkspace}
        onNavigateStaff={() => navigateTo('/staff')}
        isEnteringWorkspace={isEnteringWorkspace}
        entryError={demoEntryError}
        sessionNotice={authNotice}
        hasActiveSession={false}
      />
    );
  }

  const isViewer = authUser.role === 'viewer';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex font-sans antialiased">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        pendingOrdersCount={stats.pendingDeliveries}
        incidentsCount={incidents.filter((i) => !i.resolved).length}
        isOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        user={authUser}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Sticky Header */}
        <Header
          activeTab={activeTab}
          onToggleSidebar={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
          incidents={incidents}
          isDemoMode={authUser.role === 'demo' || authUser.role === 'viewer'}
          demoLabel={
            authUser.role === 'demo'
              ? 'Interactive workspace · Sample operational data'
              : 'Read-only workspace · Sample operational data'
          }
        />

        {/* Dynamic Main Workspace Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">

          {/* Conditional View Rendering based on activeTab */}
          {activeTab === 'overview' && (
            <OverviewView
              stats={stats}
              deliveries={deliveries}
              isDeliveriesLoading={isLoading}
              deliveriesError={error}
              onRetryDeliveries={fetchDeliveries}
              drivers={drivers}
              isDriversLoading={isDriversLoading}
              driversError={driversError}
              onRetryDrivers={fetchDrivers}
              vehicles={vehicles}
              isVehiclesLoading={isVehiclesLoading}
              vehiclesError={vehiclesError}
              onRetryVehicles={fetchVehicles}
              incidents={incidents}
              isIncidentsLoading={isIncidentsLoading}
              incidentsError={incidentsError}
              onRetryIncidents={fetchIncidents}
              onSelectDelivery={(delivery) => setSelectedDelivery(delivery)}
              onCreateDelivery={
                !isViewer
                  ? () => {
                      setMutationError(null);
                      setIsCreateModalOpen(true);
                    }
                  : undefined
              }
              onDispatchDelivery={
                !isViewer
                  ? (delivery) => {
                      setDispatchError(null);
                      setDispatchTargetDelivery(delivery ?? null);
                      setIsDispatchModalOpen(true);
                    }
                  : undefined
              }
              onNavigate={(tab) => setActiveTab(tab)}
              readOnly={isViewer}
            />
          )}

          {activeTab === 'orders' && (
            <DeliveriesTable
              deliveries={deliveries}
              isLoading={isLoading}
              error={error}
              onRetry={fetchDeliveries}
              onSelectDelivery={(delivery) => setSelectedDelivery(delivery)}
              onCreateDelivery={
                !isViewer
                  ? () => {
                      setMutationError(null);
                      setIsCreateModalOpen(true);
                    }
                  : undefined
              }
              onDispatchDelivery={
                !isViewer
                  ? (delivery) => {
                      setDispatchError(null);
                      setDispatchTargetDelivery(delivery ?? null);
                      setIsDispatchModalOpen(true);
                    }
                  : undefined
              }
              onEditDelivery={
                !isViewer
                  ? (delivery) => {
                      setMutationError(null);
                      setEditingDelivery(delivery);
                    }
                  : undefined
              }
              onDeleteDelivery={
                !isViewer
                  ? (delivery) => {
                      setMutationError(null);
                      setDeletingDelivery(delivery);
                    }
                  : undefined
              }
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
            />
          )}

          {activeTab === 'drivers' && (
            <DriverStatus
              drivers={drivers}
              isLoading={isDriversLoading}
              error={driversError}
              onRetry={fetchDrivers}
              onAddDriver={
                !isViewer
                  ? () => {
                      setEditingDriver(null);
                      setDriverMutationError(null);
                      setIsDriverFormOpen(true);
                    }
                  : undefined
              }
              onEditDriver={
                !isViewer
                  ? (driver) => {
                      setEditingDriver(driver);
                      setDriverMutationError(null);
                      setIsDriverFormOpen(true);
                    }
                  : undefined
              }
              onSelectDriver={(driver) => setSelectedDriver(driver)}
              onToggleActive={!isViewer ? handleToggleDriverActive : undefined}
              togglingDriverId={togglingDriverId}
            />
          )}

          {activeTab === 'vehicles' && (
            <VehiclesView
              vehicles={vehicles}
              isLoading={isVehiclesLoading}
              error={vehiclesError}
              onRetry={fetchVehicles}
              onAddVehicle={
                !isViewer
                  ? () => {
                      setEditingVehicle(null);
                      setVehicleMutationError(null);
                      setIsVehicleFormOpen(true);
                    }
                  : undefined
              }
              onEditVehicle={
                !isViewer
                  ? (vehicle) => {
                      setEditingVehicle(vehicle);
                      setVehicleMutationError(null);
                      setIsVehicleFormOpen(true);
                    }
                  : undefined
              }
              onSelectVehicle={(vehicle) => setSelectedVehicle(vehicle)}
              onToggleActive={!isViewer ? handleToggleVehicleActive : undefined}
              togglingVehicleId={togglingVehicleId}
            />
          )}

          {activeTab === 'routes' && (
            <RoutesView
              routes={routes}
              isLoading={isRoutesLoading}
              error={routesError}
              onRetry={fetchRoutes}
              onCreateRoute={
                !isViewer
                  ? () => {
                      setRouteMutationError(null);
                      setIsRouteCreateOpen(true);
                    }
                  : undefined
              }
              onSelectRoute={(route) => {
                setRouteMutationError(null);
                setSelectedRoute(route);
              }}
            />
          )}

          {activeTab === 'incidents' && (
            <IncidentsView
              incidents={incidents}
              isLoading={isIncidentsLoading}
              error={incidentsError}
              onRetry={fetchIncidents}
              onCreateIncident={
                !isViewer
                  ? () => {
                      setEditingIncident(null);
                      setIncidentMutationError(null);
                      setIsIncidentFormOpen(true);
                    }
                  : undefined
              }
              onEditIncident={
                !isViewer
                  ? (incident) => {
                      setEditingIncident(incident);
                      setIncidentMutationError(null);
                      setIsIncidentFormOpen(true);
                    }
                  : undefined
              }
              onSelectIncident={(incident) => setSelectedIncident(incident)}
              onResolveIncident={
                !isViewer ? (id) => handleResolveIncident(id) : undefined
              }
              resolvingIncidentId={resolvingIncidentId}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              analytics={analytics}
              range={analyticsRange}
              onRangeChange={(nextRange) => setAnalyticsRange(nextRange)}
              isLoading={isAnalyticsLoading}
              error={analyticsError}
              onRetry={() => fetchAnalytics(analyticsRange)}
            />
          )}
        </main>
      </div>

      {/* 1. Slide-over Order Manifest Drawer */}
      <DeliveryDetailsModal
        delivery={selectedDelivery}
        incidents={incidents}
        onClose={() => setSelectedDelivery(null)}
        onEdit={(delivery) => {
          if (isViewer) return;
          setMutationError(null);
          setEditingDelivery(delivery);
        }}
        onDelete={(delivery) => {
          if (isViewer) return;
          setMutationError(null);
          setDeletingDelivery(delivery);
        }}
        onStatusChange={handleStatusChange}
        onDispatch={
          !isViewer
            ? (delivery) => {
                setDispatchError(null);
                setDispatchTargetDelivery(delivery);
                setIsDispatchModalOpen(true);
              }
            : undefined
        }
        onUnassign={!isViewer ? handleUnassignDelivery : undefined}
        readOnly={isViewer}
      />

      {!isViewer && (
        <>
          {/* 1b. Dispatch Assignment Modal */}
          <DispatchModal
            isOpen={isDispatchModalOpen}
            initialDelivery={dispatchTargetDelivery}
            deliveries={deliveries}
            drivers={drivers}
            vehicles={vehicles}
            onClose={() => {
              setIsDispatchModalOpen(false);
              setDispatchTargetDelivery(null);
              setDispatchError(null);
            }}
            onAssign={handleAssignDelivery}
            isSubmitting={isDispatching}
            serverError={dispatchError}
          />

          {/* 2. Create Delivery Modal */}
          <CreateDeliveryModal
            isOpen={isCreateModalOpen}
            onClose={() => {
              setIsCreateModalOpen(false);
              setMutationError(null);
            }}
            onSubmit={handleCreateDelivery}
            isSubmitting={isSubmitting}
            serverError={mutationError}
          />

          {/* 3. Edit Delivery Modal */}
          <EditDeliveryModal
            delivery={editingDelivery}
            isOpen={editingDelivery !== null}
            onClose={() => {
              setEditingDelivery(null);
              setMutationError(null);
            }}
            onSubmit={handleUpdateDelivery}
            isSubmitting={isSubmitting}
            serverError={mutationError}
          />

          {/* 4. Delete Confirmation Dialog */}
          <DeleteConfirmationDialog
            isOpen={deletingDelivery !== null}
            delivery={deletingDelivery}
            onConfirm={handleDeleteDelivery}
            onCancel={() => {
              setDeletingDelivery(null);
              setMutationError(null);
            }}
            isDeleting={isSubmitting}
            error={mutationError}
          />
        </>
      )}

      {/* 5. Driver Details Slide-over Drawer */}
      <DriverDetailsModal
        driver={selectedDriver}
        onClose={() => setSelectedDriver(null)}
        onEdit={(driver) => {
          if (isViewer) return;
          setEditingDriver(driver);
          setDriverMutationError(null);
          setIsDriverFormOpen(true);
        }}
        onToggleActive={handleToggleDriverActive}
        isTogglingActive={selectedDriver !== null && togglingDriverId === selectedDriver.id}
        readOnly={isViewer}
      />

      {/* 6. Create / Edit Driver Modal */}
      {!isViewer && (
        <DriverFormModal
          isOpen={isDriverFormOpen}
          driver={editingDriver}
          onClose={() => {
            setIsDriverFormOpen(false);
            setEditingDriver(null);
            setDriverMutationError(null);
          }}
          onSubmit={handleSaveDriver}
          isSubmitting={isDriverSubmitting}
          serverError={driverMutationError}
        />
      )}

      {/* 7. Vehicle Details Slide-over Drawer */}
      <VehicleDetailsModal
        vehicle={selectedVehicle}
        onClose={() => setSelectedVehicle(null)}
        onEdit={(vehicle) => {
          if (isViewer) return;
          setEditingVehicle(vehicle);
          setVehicleMutationError(null);
          setIsVehicleFormOpen(true);
        }}
        onToggleActive={handleToggleVehicleActive}
        isTogglingActive={selectedVehicle !== null && togglingVehicleId === selectedVehicle.id}
        readOnly={isViewer}
      />

      {/* 8. Create / Edit Vehicle Modal */}
      {!isViewer && (
        <VehicleFormModal
          isOpen={isVehicleFormOpen}
          vehicle={editingVehicle}
          onClose={() => {
            setIsVehicleFormOpen(false);
            setEditingVehicle(null);
            setVehicleMutationError(null);
          }}
          onSubmit={handleSaveVehicle}
          isSubmitting={isVehicleSubmitting}
          serverError={vehicleMutationError}
        />
      )}

      {/* 9. Incident Details Slide-over Drawer */}
      <IncidentDetailsModal
        incident={selectedIncident}
        onClose={() => setSelectedIncident(null)}
        onEdit={(incident) => {
          if (isViewer) return;
          setEditingIncident(incident);
          setIncidentMutationError(null);
          setIsIncidentFormOpen(true);
        }}
        onResolve={handleResolveIncident}
        isResolving={selectedIncident !== null && resolvingIncidentId === selectedIncident.id}
        readOnly={isViewer}
      />

      {/* 10. Create / Edit Incident Modal */}
      {!isViewer && (
        <IncidentFormModal
          isOpen={isIncidentFormOpen}
          incident={editingIncident}
          deliveries={deliveries}
          routes={routes}
          onClose={() => {
            setIsIncidentFormOpen(false);
            setEditingIncident(null);
            setIncidentMutationError(null);
          }}
          onSubmit={handleSaveIncident}
          isSubmitting={isIncidentSubmitting}
          serverError={incidentMutationError}
        />
      )}

      {/* 11. Route Details Slide-over Drawer */}
      <RouteDetailsModal
        route={selectedRoute}
        onClose={() => {
          setSelectedRoute(null);
          setRouteMutationError(null);
        }}
        onReorderStops={handleReorderRouteStops}
        onStartRoute={handleStartRoute}
        onCompleteStop={handleCompleteRouteStop}
        onSkipStop={handleSkipRouteStop}
        onCancelRoute={handleCancelRoute}
        isMutating={isRouteSubmitting}
        mutationError={routeMutationError}
        readOnly={isViewer}
      />

      {/* 12. Create Route Modal */}
      {!isViewer && (
        <RouteCreateModal
          isOpen={isRouteCreateOpen}
          deliveries={deliveries}
          drivers={drivers}
          vehicles={vehicles}
          routes={routes}
          onClose={() => {
            setIsRouteCreateOpen(false);
            setRouteMutationError(null);
          }}
          onSubmit={handleCreateRoute}
          isSubmitting={isRouteSubmitting}
          serverError={routeMutationError}
        />
      )}

      {/* 13. Notification Toast for Mutation Results */}
      <NotificationToast
        toast={toast}
        onClose={() => setToast(null)}
      />
    </div>
  );
};

export default App;
