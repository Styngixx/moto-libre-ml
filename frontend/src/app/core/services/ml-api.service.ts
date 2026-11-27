import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  KMeansAnalyzeResponse,
  KMeansElbowResponse,
  NuevoClienteKMeans,
  RfMetricsResponse,
  RfPredictRequest,
  RfPredictResponse,
} from '../models/motolibre.models';

@Injectable({ providedIn: 'root' })
export class MlApiService {
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl;

  getRfMetrics(): Observable<RfMetricsResponse> {
    return this.http.get<RfMetricsResponse>(`${this.baseUrl}/rf/metrics`);
  }

  predictFalla(payload: RfPredictRequest): Observable<RfPredictResponse> {
    return this.http.post<RfPredictResponse>(`${this.baseUrl}/rf/predict`, payload);
  }

  getKMeansElbow(): Observable<KMeansElbowResponse> {
    return this.http.get<KMeansElbowResponse>(`${this.baseUrl}/kmeans/elbow`);
  }

  analyzeKMeans(
    k: number,
    nuevoCliente: NuevoClienteKMeans | null
  ): Observable<KMeansAnalyzeResponse> {
    return this.http.post<KMeansAnalyzeResponse>(`${this.baseUrl}/kmeans/analyze`, {
      k,
      nuevo_cliente: nuevoCliente,
    });
  }

  getExportCsvUrl(k: number): string {
    return `${this.baseUrl}/kmeans/export-csv?k=${k}`;
  }
}
