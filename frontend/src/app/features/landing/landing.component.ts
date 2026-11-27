import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="min-h-screen bg-white text-slate-900 flex flex-col">
      <!-- NAVBAR CONVENCIONAL -->
      <header class="sticky top-0 z-40 bg-[#0B1120]/95 backdrop-blur border-b border-slate-800 text-white">
        <div class="max-w-7xl mx-auto px-5 h-20 flex items-center justify-between">
          <a routerLink="/" class="flex items-center gap-3">
            <div class="w-10 h-10 rounded bg-rose-600 flex items-center justify-center font-display font-extrabold text-xl tracking-wider shadow">
              ML
            </div>
            <div>
              <span class="font-display font-extrabold text-2xl tracking-wider uppercase block leading-none">
                MotoLibre
              </span>
              <span class="text-[10px] uppercase tracking-widest text-slate-400">
                Taller & Diagnóstico
              </span>
            </div>
          </a>

          <nav class="hidden md:flex items-center gap-7 text-xs font-bold uppercase tracking-wider text-slate-300">
            <a routerLink="/" class="text-white border-b-2 border-rose-600 pb-1">Inicio</a>
            <a href="#servicios" class="hover:text-rose-400 transition">Servicios</a>
            <a href="#calidad" class="hover:text-rose-400 transition">Taller</a>
            <a routerLink="/recepcion" class="hover:text-rose-400 transition">Recepción</a>
            <a routerLink="/historial" class="hover:text-rose-400 transition">Historial</a>
            <a routerLink="/ml-triaje" class="hover:text-rose-400 transition">IA Triaje</a>
            <a routerLink="/ml-segmentacion" class="hover:text-rose-400 transition">K-Means</a>
          </nav>

          <a
            routerLink="/recepcion"
            class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-lg shadow-rose-600/25"
          >
            Nueva Recepción
            <span class="w-5 h-5 rounded-full bg-white text-rose-600 flex items-center justify-center text-xs font-extrabold">→</span>
          </a>
        </div>
      </header>

      <!-- HERO DIAGONAL ESTILO AUTORIX -->
      <section class="relative bg-[#0B1120] text-white overflow-hidden">
        <div class="absolute inset-0 opacity-20 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px]"></div>
        <div class="hidden lg:block absolute top-0 right-0 w-[44%] h-full bg-gradient-to-br from-rose-600 to-rose-800 -skew-x-12 translate-x-20 opacity-95"></div>

        <div class="relative max-w-7xl mx-auto px-5 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div class="lg:col-span-7 space-y-6">
            <div class="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-rose-400">
              <span class="text-rose-500 font-mono">//</span> Mecánicos Especializados & Diagnóstico Cloud
            </div>

            <h1 class="font-display font-extrabold text-5xl sm:text-6xl md:text-7xl uppercase leading-[0.95] tracking-tight">
              Servicio Técnico & <br />
              <span class="text-rose-500">Mantenimiento</span> Integral
            </h1>

            <p class="text-slate-300 text-base md:text-lg max-w-xl leading-relaxed">
              Recepción digital estandarizada, trazabilidad histórica por placa en la nube y soporte de diagnóstico inteligente para motocicletas y vehículos ligeros.
            </p>

            <div class="pt-2 flex flex-wrap items-center gap-4">
              <a
                routerLink="/recepcion"
                class="inline-flex items-center gap-3 px-7 py-3.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-widest transition shadow-xl shadow-rose-600/30"
              >
                Registrar Vehículo
                <span class="w-6 h-6 rounded-full bg-white text-rose-600 flex items-center justify-center font-extrabold">→</span>
              </a>

              <a
                routerLink="/historial"
                class="inline-flex items-center gap-2 px-7 py-3.5 rounded-full border border-slate-600 hover:border-white text-white font-bold text-xs uppercase tracking-widest transition"
              >
                Consultar Historial
              </a>
            </div>
          </div>

          <!-- TARJETA TÉCNICA VISUAL DERECHA -->
          <div class="lg:col-span-5">
            <div class="bg-[#111827]/95 backdrop-blur border border-slate-700/80 rounded-2xl p-6 shadow-2xl space-y-5">
              <div class="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <span class="text-[11px] font-mono uppercase text-rose-400 block">Sistema Operativo MotoLibre</span>
                  <h2 class="font-display font-bold text-2xl uppercase tracking-wide">Módulos Activos del Taller</h2>
                </div>
                <span class="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-400 font-mono text-xs font-bold">
                  EN LÍNEA
                </span>
              </div>

              <div class="space-y-3">
                <a routerLink="/recepcion" class="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 transition group">
                  <div>
                    <div class="font-bold text-sm text-white group-hover:text-rose-400 transition">01. Recepción Digital</div>
                    <div class="text-xs text-slate-400">Registro de propietario, placa y síntomas</div>
                  </div>
                  <span class="font-mono text-xs text-slate-400 group-hover:text-white">→</span>
                </a>

                <a routerLink="/historial" class="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 transition group">
                  <div>
                    <div class="font-bold text-sm text-white group-hover:text-rose-400 transition">02. Historial Vehicular</div>
                    <div class="text-xs text-slate-400">Búsqueda instantánea por placa en Supabase</div>
                  </div>
                  <span class="font-mono text-xs text-slate-400 group-hover:text-white">→</span>
                </a>

                <a routerLink="/ml-triaje" class="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 transition group">
                  <div>
                    <div class="font-bold text-sm text-white group-hover:text-rose-400 transition">03. Triaje de Fallas (Random Forest)</div>
                    <div class="text-xs text-slate-400">Predicción supervisada y matriz de confusión</div>
                  </div>
                  <span class="font-mono text-xs text-slate-400 group-hover:text-white">→</span>
                </a>

                <a routerLink="/ml-segmentacion" class="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 transition group">
                  <div>
                    <div class="font-bold text-sm text-white group-hover:text-rose-400 transition">04. Segmentación de Clientes (K-Means)</div>
                    <div class="text-xs text-slate-400">Clústeres PCA 2D y campañas preventivas</div>
                  </div>
                  <span class="font-mono text-xs text-slate-400 group-hover:text-white">→</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- SECCIÓN 2: POR QUÉ ELEGIRNOS (3 COLUMNAS COMO IMAGEN 2) -->
      <section id="servicios" class="py-20 bg-stone-50">
        <div class="max-w-7xl mx-auto px-5">
          <div class="text-center max-w-2xl mx-auto mb-14 space-y-2">
            <div class="text-xs font-bold uppercase tracking-widest text-rose-600">
              <span class="font-mono">//</span> Nuestros Pilares Operativos
            </div>
            <h2 class="font-display font-extrabold text-4xl md:text-5xl uppercase text-slate-900">
              Precisión Mecánica y Trazabilidad Real
            </h2>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div class="bg-white rounded-xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col">
              <div class="h-36 bg-gradient-to-r from-slate-900 to-slate-800 p-6 flex items-end justify-between text-white">
                <span class="font-display font-extrabold text-3xl uppercase">Estándar Técnico</span>
                <span class="font-mono text-xs px-2.5 py-1 rounded bg-rose-600 font-bold">RECEPCIÓN</span>
              </div>
              <div class="p-6 flex-1 flex flex-col justify-between space-y-4">
                <p class="text-sm text-slate-600 leading-relaxed">
                  Capturamos kilometraje, antigüedad y síntomas específicos desde el primer minuto, separando el reporte del cliente de la evaluación del mecánico.
                </p>
                <a routerLink="/recepcion" class="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-600 hover:text-rose-700">
                  Ir a Recepción <span>→</span>
                </a>
              </div>
            </div>

            <div class="bg-white rounded-xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col">
              <div class="h-36 bg-gradient-to-r from-rose-700 to-rose-600 p-6 flex items-end justify-between text-white">
                <span class="font-display font-extrabold text-3xl uppercase">Historial en Nube</span>
                <span class="font-mono text-xs px-2.5 py-1 rounded bg-slate-950 font-bold">SUPABASE</span>
              </div>
              <div class="p-6 flex-1 flex flex-col justify-between space-y-4">
                <p class="text-sm text-slate-600 leading-relaxed">
                  Cada ingreso queda indexado por número de placa en PostgreSQL para consultar antecedentes, reparaciones previas y constancias al instante.
                </p>
                <a routerLink="/historial" class="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-600 hover:text-rose-700">
                  Buscar por Placa <span>→</span>
                </a>
              </div>
            </div>

            <div class="bg-white rounded-xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col">
              <div class="h-36 bg-gradient-to-r from-slate-900 to-blue-950 p-6 flex items-end justify-between text-white">
                <span class="font-display font-extrabold text-3xl uppercase">Analítica & ML</span>
                <span class="font-mono text-xs px-2.5 py-1 rounded bg-blue-600 font-bold">PYTHON API</span>
              </div>
              <div class="p-6 flex-1 flex flex-col justify-between space-y-4">
                <p class="text-sm text-slate-600 leading-relaxed">
                  Apoyamos el diagnóstico con Random Forest (150 árboles) y segmentamos la cartera de vehículos con K-Means para mantenimiento preventivo.
                </p>
                <a routerLink="/ml-triaje" class="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-600 hover:text-rose-700">
                  Abrir Modelos IA <span>→</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- SECCIÓN 3: COMPROMETIDOS CON LA CALIDAD (BLOQUE INFERIOR COMO IMAGEN 2) -->
      <section id="calidad" class="py-20 bg-[#0B1120] text-white">
        <div class="max-w-7xl mx-auto px-5 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div class="lg:col-span-5">
            <div class="relative p-8 rounded-2xl bg-slate-900 border-2 border-rose-600/80 shadow-2xl space-y-4">
              <div class="text-xs font-mono uppercase tracking-widest text-rose-400">Garantía de Servicio</div>
              <div class="font-display font-extrabold text-4xl uppercase leading-tight">
                Diagnóstico Respaldado por Datos Reales
              </div>
              <p class="text-sm text-slate-300 leading-relaxed">
                Cada orden registrada en recepción alimenta el expediente digital del vehículo, evitando diagnósticos repetidos y mejorando la transparencia con el propietario.
              </p>
            </div>
          </div>

          <div class="lg:col-span-7 space-y-6">
            <div class="text-xs font-bold uppercase tracking-widest text-rose-500">
              <span class="font-mono">//</span> Sobre MotoLibre
            </div>
            <h2 class="font-display font-extrabold text-4xl md:text-5xl uppercase leading-none">
              Comprometidos con la Calidad en Cada Intervención
            </h2>
            <p class="text-slate-300 text-sm md:text-base leading-relaxed">
              Integramos la experiencia del equipo técnico con herramientas digitales modernas: recepción ágil, consulta inmediata por placa y modelos predictivos calibrados con históricos reales del taller.
            </p>

            <div class="grid grid-cols-2 sm:grid-cols-3 gap-6 pt-4 border-t border-slate-800">
              <div>
                <div class="font-display font-extrabold text-4xl text-rose-500">88.3%</div>
                <div class="text-xs uppercase tracking-wider text-slate-400 mt-1">Exactitud Triaje RF</div>
              </div>
              <div>
                <div class="font-display font-extrabold text-4xl text-white">1,000+</div>
                <div class="text-xs uppercase tracking-wider text-slate-400 mt-1">Registros Analizados</div>
              </div>
              <div>
                <div class="font-display font-extrabold text-4xl text-emerald-400">100%</div>
                <div class="text-xs uppercase tracking-wider text-slate-400 mt-1">Trazabilidad por Placa</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- FOOTER -->
      <footer class="bg-slate-950 text-slate-400 border-t border-slate-900 py-8 text-xs">
        <div class="max-w-7xl mx-auto px-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div class="font-bold text-white uppercase tracking-wider">
            MotoLibre · Plataforma de Gestión Técnica & Analítica
          </div>
          <div class="flex flex-wrap gap-5">
            <a routerLink="/recepcion" class="hover:text-white">Recepción</a>
            <a routerLink="/historial" class="hover:text-white">Historial</a>
            <a routerLink="/ml-triaje" class="hover:text-white">Random Forest</a>
            <a routerLink="/ml-segmentacion" class="hover:text-white">K-Means</a>
          </div>
        </div>
      </footer>
    </div>
  `,
})
export class LandingComponent {}