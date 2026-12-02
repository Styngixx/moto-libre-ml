import {
    ActivatedRouteSnapshot,
    DetachedRouteHandle,
    RouteReuseStrategy
  } from '@angular/router';
  
  export class CustomRouteReuseStrategy implements RouteReuseStrategy {
    private readonly handlers = new Map<string, DetachedRouteHandle>();
    private readonly rutasPersistentes = new Set([
      'recepcion',
      'historial',
      'ml-triaje',
      'ml-segmentacion'
    ]);
  
    private getRouteKey(route: ActivatedRouteSnapshot): string | null {
      const path = route.routeConfig?.path ?? null;
      if (!path || !this.rutasPersistentes.has(path)) {
        return null;
      }
      return path;
    }
  
    shouldDetach(route: ActivatedRouteSnapshot): boolean {
      return this.getRouteKey(route) !== null;
    }
  
    store(route: ActivatedRouteSnapshot, handle: DetachedRouteHandle | null): void {
      const key = this.getRouteKey(route);
      if (key && handle) {
        this.handlers.set(key, handle);
      }
    }
  
    shouldAttach(route: ActivatedRouteSnapshot): boolean {
      const key = this.getRouteKey(route);
      return key !== null && this.handlers.has(key);
    }
  
    retrieve(route: ActivatedRouteSnapshot): DetachedRouteHandle | null {
      const key = this.getRouteKey(route);
      if (!key) return null;
      return this.handlers.get(key) ?? null;
    }
  
    shouldReuseRoute(future: ActivatedRouteSnapshot, curr: ActivatedRouteSnapshot): boolean {
      return future.routeConfig === curr.routeConfig;
    }
  }