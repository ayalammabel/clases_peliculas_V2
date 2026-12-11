
(function () {
    'use strict';

    const instrumentos = {
        recuerdos: {
            archivo: 'data/estudiantes-recuerdos-v2.json',
            titulo: 'Recuerdos de la experiencia',
            descripcion: 'Exploración de los aprendizajes, emociones y experiencias que permanecen en la memoria de los estudiantes.'
        },
        reflexiones: {
            archivo: 'data/estudiantes-reflexiones-v2.json',
            titulo: 'Nuevas miradas y reflexiones',
            descripcion: 'Exploración de las reflexiones y nuevas comprensiones que los estudiantes identifican a partir de su experiencia en Clases de Película.'
        }
    };

    const colores = {
        morado: '#76549A',
        moradoActivo: '#503477',
        amarillo: '#EBC74E',
        amarilloActivo: '#D6A92D',
        gris: '#E1DFE5',
        texto: '#302C35',
        seleccion: '#EEE8F5'
    };

    const cache = {};
    const graficosActivos = [];

    let root;
    let data;
    let instrumento = 'recuerdos';

    let dimensionActiva = null;
    let subdimensionActiva = null;
    let miradaActiva = null;
    let tematicaActiva = null;

    let pagina = 0;
    let paginaMiradas = 0;
    let solicitud = 0;

    const testimoniosPorPagina = 3;

    // ==========================================
    // FUNCIONES GENERALES
    // ==========================================

    function esc(valor) {
        return String(valor ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function porcentaje(valor) {
        return Number(valor || 0).toLocaleString('es-CO', {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1
        }) + '%';
    }

    function calcularPorcentaje(frecuencia, total) {
        return Number(total) > 0
            ? Number(frecuencia) * 100 / Number(total)
            : 0;
    }

    function nombreDimension(id) {
        return data.dimensiones.find(
            d => d.id === id
        )?.nombre || id;
    }

    function nombreSubdimension(id) {
        return data.subdimensiones.find(
            s => s.id === id
        )?.nombre || id;
    }

    function nombreMirada(id) {
        return (data.resultados_miradas || []).find(
            m => m.id_mirada === id
        )?.mirada || '';
    }

    function nombreTematica(id) {
        return (data.resultados_tematicas || []).find(
            t => t.id_tematica === id
        )?.tematica || '';
    }

    // ==========================================
    // PREPARACIÓN DE RESULTADOS
    // ==========================================

    function dimensionesVisibles() {

        return data.resultados_dimensiones
            .filter(d => Number(d.frecuencia) > 0)
            .map(d => ({
                ...d,
                id: d.id_dimension,
                nombre: nombreDimension(d.id_dimension)
            }))
            .sort((a, b) => b.porcentaje - a.porcentaje);
    }

    function subdimensionesVisibles() {

        return data.resultados_subdimensiones
            .filter(s =>
                s.id_dimension === dimensionActiva &&
                Number(s.frecuencia) > 0
            )
            .map(s => ({
                ...s,
                id: s.id_subdimension,
                nombre: nombreSubdimension(s.id_subdimension)
            }))
            .sort((a, b) => b.porcentaje - a.porcentaje);
    }

    function basePerspectiva() {

        return Number(
            data.resultados_perspectiva?.[0]
                ?.total_transcripciones || 0
        );
    }

    function totalCambiosPerspectiva() {

        return (data.resultados_perspectiva || [])
            .filter(p =>
                ['P01', 'P02'].includes(p.id_perspectiva)
            )
            .reduce(
                (total, p) => total + Number(p.frecuencia),
                0
            );
    }

    function perspectivasVisibles() {

        return (data.resultados_perspectiva || [])
            .map(p => ({
                ...p,
                id: p.id_perspectiva,
                nombre: p.perspectiva,
                porcentaje: calcularPorcentaje(
                    p.frecuencia,
                    p.total_transcripciones
                )
            }))
            .sort((a, b) => a.id.localeCompare(b.id));
    }

    function baseMiradas() {

        return Number(
            data.resultados_miradas?.[0]
                ?.total_transcripciones ??
            totalCambiosPerspectiva()
        );
    }

    function miradasVisibles() {

        return (data.resultados_miradas || [])
            .filter(m => Number(m.frecuencia) > 0)
            .map(m => ({
                ...m,
                id: m.id_mirada,
                nombre: m.mirada,
                porcentaje: calcularPorcentaje(
                    m.frecuencia,
                    m.total_transcripciones
                )
            }))
            .sort((a, b) => a.id.localeCompare(b.id));
    }

    function tematicasVisibles() {

        return (data.resultados_tematicas || [])
            .filter(t =>
                t.id_mirada === miradaActiva &&
                Number(t.frecuencia) > 0
            )
            .map(t => ({
                ...t,
                id: t.id_tematica,
                nombre: t.tematica,
                porcentaje: calcularPorcentaje(
                    t.frecuencia,
                    t.total_mirada
                )
            }))
            .sort((a, b) => b.porcentaje - a.porcentaje);
    }

    // ==========================================
    // CARGA DE INSTRUMENTOS
    // ==========================================

    async function cargarInstrumento(tipo) {

        if (!instrumentos[tipo]) return;

        const solicitudActual = ++solicitud;

        instrumento = tipo;

        actualizarEncabezado();
        liberarGraficos();

        root.innerHTML = `
            <p class="rv2-empty">
                Cargando resultados...
            </p>
        `;

        try {

            if (!cache[tipo]) {

                const respuesta = await fetch(
                    instrumentos[tipo].archivo
                );

                if (!respuesta.ok) {
                    throw new Error(
                        'Error HTTP ' + respuesta.status
                    );
                }

                cache[tipo] = await respuesta.json();
            }

            if (solicitudActual !== solicitud) return;

            data = cache[tipo];

            dimensionActiva =
                dimensionesVisibles()[0]?.id || null;

            subdimensionActiva = null;

            miradaActiva = miradasVisibles()
                .filter(m => m.id !== 'M04')
                .sort((a, b) => b.porcentaje - a.porcentaje)[0]?.id
                || miradasVisibles()[0]?.id
                || null;

            tematicaActiva = null;

            pagina = 0;
            paginaMiradas = 0;

            render();

        } catch (error) {

            if (solicitudActual !== solicitud) return;

            console.error(error);

            root.innerHTML = `
                <div class="rv2-empty">
                    No fue posible cargar los resultados.
                    Verifica la ubicación y estructura
                    del archivo JSON.
                </div>
            `;
        }
    }

    function actualizarEncabezado() {

        const config = instrumentos[instrumento];

        const titulo =
            document.getElementById('instrumento-titulo');

        const descripcion =
            document.getElementById('instrumento-descripcion');

        if (titulo) {
            titulo.textContent = config.titulo;
        }

        if (descripcion) {
            descripcion.textContent = config.descripcion;
        }

        document.querySelectorAll(
            '[data-estudiantes-instrumento]'
        ).forEach(boton => {

            const activo =
                boton.dataset.estudiantesInstrumento === instrumento;

            boton.classList.toggle('is-active', activo);

            boton.setAttribute(
                'aria-pressed',
                String(activo)
            );
        });
    }

    // ==========================================
    // INDICADORES GENERALES
    // ==========================================

    function indicadores() {

        const i = data.indicadores || {};

        const elementos = [
            [
                i.estudiantes ?? data.transcripciones.length,
                'Estudiantes con respuestas'
            ],
            [
                i.aportes ?? 0,
                'Respuestas analizadas'
            ],
            [
                data.dimensiones.length,
                'Dimensiones'
            ],
            [
                data.subdimensiones.length,
                'Subdimensiones'
            ]
        ];

        return `
            <div class="rv2-indicadores">

                ${elementos.map(([valor, etiqueta]) => `
                    <div class="rv2-indicador">
                        <strong>${esc(valor)}</strong>
                        <span>${esc(etiqueta)}</span>
                    </div>
                `).join('')}

            </div>
        `;
    }

    // ==========================================
    // GRÁFICOS - APACHE ECHARTS
    // ==========================================

    function liberarGraficos() {

        graficosActivos.forEach(item => {

            item.observer?.disconnect();
            item.chart.dispose();

        });

        graficosActivos.length = 0;
    }

    function categoriaActiva(tipo) {

        return {
            dimension: dimensionActiva,
            subdimension: subdimensionActiva,
            mirada: miradaActiva,
            tematica: tematicaActiva
        }[tipo] || null;
    }

    function colorCategoria(tipo, item) {

        const seleccionado =
            categoriaActiva(tipo) === item.id;

        if (tipo === 'perspectiva') {

            const paleta = {
                P01: '#503477',
                P02: '#947AB1',
                P03: '#A19BAA',
                P04: '#C5C1CA'
            };

            return paleta[item.id] || colores.morado;
        }

        if (item.id === 'M04') {
            return '#A19BAA';
        }

        if (
            tipo === 'subdimension' ||
            tipo === 'tematica'
        ) {
            return seleccionado
                ? colores.amarilloActivo
                : colores.amarillo;
        }

        return seleccionado
            ? colores.moradoActivo
            : colores.morado;
    }

    function crearGrafico(id, filas, tipo) {
        filas = [...filas].sort(
            (a, b) => Number(b.porcentaje) - Number(a.porcentaje)
        );
        const contenedor = document.getElementById(id);

        if (!contenedor) return;
        if (!filas.length) {

            contenedor.innerHTML = `
                <div class="rv2-empty">
                    No se identificaron respuestas
                    asociadas a esta categoría.
                </div>
            `;

            return;
        }

        const apilado = [
            'dimension',
            'subdimension',
            'tematica'
        ].includes(tipo);

        const interactivo = tipo !== 'perspectiva';

        const amarillo = [
            'subdimension',
            'tematica'
        ].includes(tipo);

        const colorBase = amarillo
            ? colores.amarillo
            : colores.morado;

        const seleccionado = categoriaActiva(tipo);

        const nombres = filas.map(item => item.nombre);

        const valores = filas.map(item =>
            Math.max(
                0,
                Math.min(100, Number(item.porcentaje) || 0)
            )
        );

        if (typeof window.echarts === 'undefined') {

            graficoRespaldo(contenedor, filas, tipo);
            return;
        }

        contenedor.style.height =
            Math.max(
                170,
                filas.length * 72 + (apilado ? 72 : 44)
            ) + 'px';

        const anchoEtiqueta = () =>
            Math.max(
                92,
                Math.min(
                    240,
                    contenedor.clientWidth * 0.36
                )
            );

        let chart;
        let observer;

        try {

            chart = echarts.init(
                contenedor,
                null,
                { renderer: 'svg' }
            );

            const series = [
                {
                    name: apilado
                        ? 'Identificada'
                        : 'Porcentaje',

                    type: 'bar',

                    ...(apilado ? { stack: 'total' } : {}),

                    barMaxWidth: 32,

                    itemStyle: {
                        color: colorBase
                    },

                    data: valores.map((valor, i) => ({

                        value: valor,

                        itemStyle: {

                            color: colorCategoria(
                                tipo,
                                filas[i]
                            ),

                            opacity:
                                !interactivo ||
                                !seleccionado ||
                                filas[i].id === seleccionado
                                    ? 1
                                    : 0.83
                        },

                        label: {

                            show: true,

                            position:
                                apilado && valor >= 18
                                    ? 'inside'
                                    : 'right',

                            distance: 5,

                            fontSize: 11,
                            fontWeight: 700,

                            color:
                                apilado &&
                                valor >= 18 &&
                                !amarillo
                                    ? '#FFFFFF'
                                    : colores.moradoActivo,

                            formatter: porcentaje(valor)
                        }
                    }))
                }
            ];

            if (apilado) {

                series.push({

                    name: 'No identificada',

                    type: 'bar',

                    stack: 'total',

                    barMaxWidth: 32,

                    itemStyle: {
                        color: colores.gris
                    },

                    data: valores.map(valor => ({

                        value: 100 - valor,

                        label: {

                            show: 100 - valor > 0.00001,

                            position:
                                100 - valor >= 18
                                    ? 'inside'
                                    : 'right',

                            distance: 5,

                            fontSize: 11,

                            color: '#514959',

                            formatter: porcentaje(100 - valor)
                        }
                    }))
                });
            }

            chart.setOption({

                animation: true,

                animationDuration: 300,

                textStyle: {
                    fontFamily: 'system-ui, Arial, sans-serif',
                    fontSize: 12,
                    color: '#453D50'
                },

                legend: apilado ? {

                    top: 0,
                    left: 'center',

                    icon: 'circle',

                    itemWidth: 10,
                    itemHeight: 10,

                    selectedMode: false,

                    data: [
                        'Identificada',
                        'No identificada'
                    ]

                } : {
                    show: false
                },

                grid: {

                    left: Math.round(anchoEtiqueta() + 20),

                    right: apilado ? 43 : 58,

                    top: apilado ? 37 : 12,

                    bottom: 34,

                    containLabel: false
                },

                tooltip: {

                    trigger: 'axis',

                    confine: true,

                    axisPointer: {

                        type: 'shadow',

                        shadowStyle: {
                            color: 'rgba(121,85,157,0.07)'
                        }
                    },

                    formatter: function (params) {

                        const indice = params?.[0]?.dataIndex;

                        if (!filas[indice]) return '';

                        const item = filas[indice];

                        const valor = valores[indice];

                        return `
                            <strong>${esc(item.nombre)}</strong>
                            <br>
                            ${apilado
                                ? 'Identificada'
                                : 'Porcentaje'}:
                            ${porcentaje(valor)}
                            <br>
                            ${esc(item.frecuencia)} estudiantes
                            ${apilado ? `
                                <br>
                                No identificada:
                                ${porcentaje(100 - valor)}
                            ` : ''}
                        `;
                    }
                },

                xAxis: {

                    type: 'value',

                    min: 0,
                    max: 100,
                    interval: 25,

                    axisLabel: {
                        formatter: '{value}%',
                        color: '#756D80',
                        fontSize: 11
                    },

                    axisLine: {
                        show: true,
                        lineStyle: {
                            color: '#CFC9D6'
                        }
                    },

                    axisTick: {
                        show: false
                    },

                    splitLine: {

                        show: true,

                        lineStyle: {
                            color: '#E2DEE7',
                            type: 'dashed'
                        }
                    }
                },

                yAxis: {

                    type: 'category',

                    inverse: true,

                    triggerEvent: interactivo,

                    data: filas.map(item => ({

                        value: item.nombre,

                        textStyle: {

                            fontWeight:
                                item.id === seleccionado
                                    ? 700
                                    : 400,

                            color:
                                item.id === seleccionado
                                    ? colores.moradoActivo
                                    : '#453D50',

                            backgroundColor:
                                item.id === seleccionado
                                    ? colores.seleccion
                                    : 'transparent',

                            borderRadius: 4,

                            padding:
                                item.id === seleccionado
                                    ? [4, 5]
                                    : 0
                        }
                    })),

                    axisTick: {
                        show: false
                    },

                    axisLine: {
                        show: false
                    },

                    axisLabel: {

                        interval: 0,

                        width: anchoEtiqueta(),

                        overflow: 'break',

                        lineHeight: 14,

                        fontSize: 11,

                        margin: 9,

                        color: '#453D50'
                    }
                },

                series: series
            });

            if (interactivo) {

                chart.on('click', function (params) {

                    let indice = -1;

                    if (params.componentType === 'yAxis') {

                        indice = nombres.indexOf(
                            params.value
                        );

                    } else if (
                        params.componentType === 'series'
                    ) {

                        indice = params.dataIndex;
                    }

                    if (!filas[indice]) return;

                    seleccionarCategoria(
                        tipo,
                        filas[indice].id
                    );
                });

                agregarControlesTeclado(
                    contenedor,
                    filas,
                    tipo
                );
            }

            if (typeof ResizeObserver !== 'undefined') {

                observer = new ResizeObserver(() => {

                    if (!contenedor.clientWidth) return;

                    chart.resize();

                    chart.setOption({

                        grid: {
                            left: Math.round(
                                anchoEtiqueta() + 20
                            )
                        },

                        yAxis: {
                            axisLabel: {
                                width: anchoEtiqueta()
                            }
                        }
                    });
                });

                observer.observe(contenedor);
            }

            graficosActivos.push({
                chart,
                observer
            });

        } catch (error) {

            console.warn('Error ECharts:', error);

            observer?.disconnect();

            if (chart) {
                chart.dispose();
            }

            graficoRespaldo(contenedor, filas, tipo);
        }
    }

    // ==========================================
    // ACCESIBILIDAD POR TECLADO
    // ==========================================

    function agregarControlesTeclado(
        contenedor,
        filas,
        tipo
    ) {

        const controles = document.createElement('div');

        controles.className = 'ev2-accesibles';

        filas.forEach(item => {

            const boton =
                document.createElement('button');

            boton.type = 'button';

            boton.textContent =
                item.nombre + ': ' +
                porcentaje(item.porcentaje);

            boton.dataset.tipo = tipo;
            boton.dataset.id = item.id;

            boton.setAttribute(
                'aria-pressed',
                String(categoriaActiva(tipo) === item.id)
            );

            function ocultar() {

                Object.assign(boton.style, {
                    position: 'absolute',
                    width: '1px',
                    height: '1px',
                    overflow: 'hidden',
                    clipPath: 'inset(50%)',
                    padding: '0',
                    border: '0'
                });
            }

            ocultar();

            boton.addEventListener('focus', () => {

                Object.assign(boton.style, {
                    position: 'relative',
                    width: 'auto',
                    height: 'auto',
                    overflow: 'visible',
                    clipPath: 'none',
                    padding: '6px',
                    border: '1px solid #503477'
                });
            });

            boton.addEventListener('blur', ocultar);

            controles.appendChild(boton);
        });

        contenedor.after(controles);
    }

    // ==========================================
    // SVG DE RESPALDO
    // ==========================================

    function dividirTexto(texto, maximo = 34) {

        const palabras = String(texto).split(/\s+/);

        const lineas = [];

        let linea = '';

        palabras.forEach(palabra => {

            const nueva = linea
                ? linea + ' ' + palabra
                : palabra;

            if (nueva.length > maximo && linea) {

                lineas.push(linea);
                linea = palabra;

            } else {

                linea = nueva;
            }
        });

        if (linea) lineas.push(linea);

        return lineas;
    }

    function graficoRespaldo(contenedor, filas, tipo) {

        contenedor.style.height = 'auto';

        const ancho = 660;
        const inicioX = 260;
        const anchoBarra = 340;
        const altoFila = 76;
        const alto = filas.length * altoFila + 65;

        const apilado = [
            'dimension',
            'subdimension',
            'tematica'
        ].includes(tipo);

        const interactivo = tipo !== 'perspectiva';

        contenedor.innerHTML = `

            <svg
                viewBox="0 0 ${ancho} ${alto}"
                width="100%"
                xmlns="http://www.w3.org/2000/svg"
                role="group"
                aria-label="Gráfico de porcentajes"
            >

                ${[0, 25, 50, 75, 100].map(v => {

                    const x = inicioX + anchoBarra * v / 100;

                    return `
                        <line
                            x1="${x}"
                            y1="5"
                            x2="${x}"
                            y2="${alto - 35}"
                            stroke="#E2DEE7"
                            stroke-dasharray="4 4"
                        />

                        <text
                            x="${x}"
                            y="${alto - 12}"
                            text-anchor="middle"
                            font-size="11"
                            fill="#756D80"
                        >
                            ${v}%
                        </text>
                    `;

                }).join('')}

                ${filas.map((item, i) => {

                    const p = Math.max(
                        0,
                        Math.min(100, Number(item.porcentaje))
                    );

                    const w = anchoBarra * p / 100;

                    const y = 15 + i * altoFila;

                    const activo =
                        categoriaActiva(tipo) === item.id;

                    const lineas = dividirTexto(item.nombre);

                    return `

                        <g ${interactivo ? `
                            class="rv2-fila-grafico"
                            data-tipo="${tipo}"
                            data-id="${esc(item.id)}"
                            tabindex="0"
                            role="button"
                            aria-pressed="${activo}"
                            aria-label="${esc(
                                item.nombre + ': ' + porcentaje(p)
                            )}"
                            style="cursor:pointer"
                        ` : ''}>

                            <title>
                                ${esc(item.nombre)}:
                                ${item.frecuencia}
                                (${porcentaje(p)})
                            </title>

                            <rect
                                x="0"
                                y="${y - 8}"
                                width="650"
                                height="67"
                                fill="transparent"
                            />

                            ${activo ? `
                                <rect
                                    x="2"
                                    y="${y - 7}"
                                    width="248"
                                    height="64"
                                    rx="4"
                                    fill="${colores.seleccion}"
                                />
                            ` : ''}

                            <text
                                x="246"
                                y="${y + 20 - (lineas.length - 1) * 7}"
                                text-anchor="end"
                                font-size="12"
                                font-weight="${activo ? 700 : 400}"
                                fill="${colores.moradoActivo}"
                            >

                                ${lineas.map((linea, j) => `
                                    <tspan
                                        x="246"
                                        dy="${j === 0 ? 0 : 14}"
                                    >
                                        ${esc(linea)}
                                    </tspan>
                                `).join('')}

                            </text>

                            ${apilado ? `
                                <rect
                                    x="${inicioX}"
                                    y="${y}"
                                    width="${anchoBarra}"
                                    height="32"
                                    fill="${colores.gris}"
                                />
                            ` : ''}

                            <rect
                                x="${inicioX}"
                                y="${y}"
                                width="${w}"
                                height="32"
                                fill="${colorCategoria(tipo, item)}"
                            />

                            <text
                                x="${apilado && p >= 18
                                    ? inicioX + w / 2
                                    : inicioX + w + 5}"
                                y="${y + 20}"
                                text-anchor="${apilado && p >= 18
                                    ? 'middle'
                                    : 'start'}"
                                fill="${apilado &&
                                    p >= 18 &&
                                    tipo === 'dimension'
                                        ? '#FFFFFF'
                                        : colores.texto}"
                                font-size="11"
                                font-weight="700"
                            >
                                ${porcentaje(p)}
                            </text>

                            ${apilado && 100 - p > 0 ? `
                                <text
                                    x="${100 - p >= 18
                                        ? inicioX + w +
                                            (anchoBarra - w) / 2
                                        : inicioX + anchoBarra}"
                                    y="${100 - p >= 18
                                        ? y + 20
                                        : y + 46}"
                                    text-anchor="${100 - p >= 18
                                        ? 'middle'
                                        : 'end'}"
                                    font-size="11"
                                    fill="${colores.texto}"
                                >
                                    ${porcentaje(100 - p)}
                                </text>
                            ` : ''}

                        </g>
                    `;

                }).join('')}

            </svg>
        `;
    }

    // ==========================================
    // CAMBIO DE PERSPECTIVA
    // ==========================================

    function cambioPerspectiva() {

        if (
            instrumento !== 'reflexiones' ||
            !data.resultados_perspectiva?.length
        ) {
            return '';
        }

        const base = basePerspectiva();

        const cambios = totalCambiosPerspectiva();

        const valor = calcularPorcentaje(
            cambios,
            base
        );

        return `

            <section class="ev2-resultados ev2-perspectiva">

                <h2>Cambio de perspectiva</h2>

                <article class="rv2-card">

                    <div class="ev2-perspectiva-destacado">

                        <strong>
                            ${porcentaje(valor)}
                        </strong>

                        <p>
                            De los estudiantes manifestó
                            algún cambio de perspectiva,
                            total o parcial.
                        </p>

                    </div>

                    <div
                        id="ev2-grafico-perspectiva"
                        class="ev2-grafico-perspectiva"
                    ></div>

                    <p class="rv2-nota">

                        Base: ${esc(base)} estudiantes
                        con respuestas.

                        ${esc(cambios)} manifestaron
                        algún cambio de perspectiva.

                        Cada estudiante pertenece a
                        una única categoría.

                    </p>

                </article>

            </section>
        `;
    }

    // ==========================================
    // ÁMBITOS DE REFLEXIÓN Y TEMÁTICAS
    // ==========================================

    function resultadosMiradas() {

        if (
            instrumento !== 'reflexiones' ||
            !data.resultados_miradas?.length
        ) {
            return '';
        }

        const mirada = data.resultados_miradas.find(
            m => m.id_mirada === miradaActiva
        );

        const sinContenido = miradaActiva === 'M04';

        return `

            <section class="ev2-resultados ev2-miradas">

                <h2>Más allá de mi propia realidad</h2>

                <p class="rv2-nota">
                    Selecciona un ámbito de reflexión
                    o una temática para explorar
                    los testimonios asociados.
                </p>

                <div class="rv2-grid">

                    <article class="rv2-card">

                        <h3>Ámbitos de reflexión</h3>

                        <div id="ev2-grafico-miradas"></div>

                        <p class="rv2-nota">

                            Base: ${esc(baseMiradas())}
                            estudiantes que manifestaron algún
                            cambio de perspectiva.

                            Cada estudiante se clasifica
                            en un único ámbito predominante.

                        </p>

                    </article>

                    <article class="rv2-card">

                        <h3>Temáticas</h3>

                        <h4>
                            ${esc(nombreMirada(miradaActiva))}
                        </h4>

                        ${sinContenido ? `

                            <div class="rv2-empty">

                                Los estudiantes de esta
                                categoría no especificaron
                                el contenido de su reflexión.

                            </div>

                        ` : `

                            <div id="ev2-grafico-tematicas"></div>

                            <p class="rv2-nota">

                                Base:
                                ${esc(mirada?.frecuencia || 0)}
                                estudiantes de la mirada
                                seleccionada.

                                Una respuesta puede estar
                                asociada a varias temáticas,
                                por lo que los porcentajes
                                no necesariamente suman 100%.

                            </p>

                        `}

                    </article>

                </div>

                <div id="ev2-testimonios-miradas">
                    ${testimoniosMiradas()}
                </div>

            </section>
        `;
    }

    // ==========================================
    // DIMENSIONES Y SUBDIMENSIONES
    // ==========================================

    function resultados() {

        return `

            <section class="ev2-resultados">

                <h2>Resultados por dimensión</h2>

                <p class="rv2-nota">

                    Selecciona una dimensión o subdimensión
                    para explorar los testimonios asociados.

                </p>

                <div class="rv2-grid">

                    <article class="rv2-card">

                        <h3>Dimensiones</h3>

                        <div id="ev2-grafico-dimensiones"></div>

                        <p class="rv2-nota">

                            El porcentaje se calcula dividiendo
                            las respuestas asociadas a cada
                            dimensión entre el total de respuestas
                            con contenido temático identificado.

                        </p>

                    </article>

                    <article class="rv2-card">

                        <h3>Subdimensiones</h3>

                        <h4>
                            ${dimensionActiva
                                ? esc(nombreDimension(dimensionActiva))
                                : ''}
                        </h4>

                        <div id="ev2-grafico-subdimensiones"></div>

                        <p class="rv2-nota">

                            El porcentaje se calcula dividiendo
                            las respuestas asociadas a cada
                            subdimensión entre el total de
                            respuestas de la dimensión seleccionada.

                        </p>

                    </article>

                </div>

            </section>
        `;
    }

    // ==========================================
    // FILTRAR TESTIMONIOS POR DIMENSIÓN
    // ==========================================

    function obtenerTestimonios() {

        if (!dimensionActiva) return [];

        const ids = new Set(

            data.clasificaciones

                .filter(c => {

                    if (c.id_dimension !== dimensionActiva) {
                        return false;
                    }

                    if (subdimensionActiva) {

                        return c.id_subdimension ===
                            subdimensionActiva;
                    }

                    return true;
                })

                .map(c => String(c.id_transcripcion))
        );

        return data.transcripciones

            .filter(t =>
                t.incluida !== false &&
                ids.has(String(t.id_transcripcion))
            )

            .sort((a, b) =>
                a.id_transcripcion - b.id_transcripcion
            );
    }

    // ==========================================
    // FILTRAR TESTIMONIOS POR MIRADA
    // ==========================================

    function obtenerTestimoniosMiradas() {

        if (
            !miradaActiva ||
            miradaActiva === 'M04'
        ) {
            return [];
        }

        const principales = new Set(

            (data.clasificacion_mirada_principal || [])

                .filter(m =>
                    m.id_mirada === miradaActiva
                )

                .map(m =>
                    String(m.id_transcripcion)
                )
        );

        const ids = new Set(

            (data.clasificacion_miradas || [])

                .filter(c =>

                    c.id_mirada === miradaActiva &&

                    principales.has(
                        String(c.id_transcripcion)
                    ) &&

                    (
                        !tematicaActiva ||
                        c.id_tematica === tematicaActiva
                    )
                )

                .map(c => String(c.id_transcripcion))
        );

        return data.transcripciones

            .filter(t =>
                ids.has(String(t.id_transcripcion))
            )

            .sort((a, b) =>
                a.id_transcripcion - b.id_transcripcion
            );
    }

    // ==========================================
    // TARJETAS DE TESTIMONIOS
    // ==========================================

    function tarjetasTestimonios(
        lista,
        titulo,
        categoria,
        tipo
    ) {

        const esMirada = tipo === 'mirada';

        const total = lista.length;

        const maxPagina = Math.max(
            0,
            Math.ceil(total / testimoniosPorPagina) - 1
        );

        let paginaActual = esMirada
            ? paginaMiradas
            : pagina;

        paginaActual = Math.min(
            Math.max(0, paginaActual),
            maxPagina
        );

        if (esMirada) {
            paginaMiradas = paginaActual;
        } else {
            pagina = paginaActual;
        }

        const inicio =
            paginaActual * testimoniosPorPagina;

        const fin = Math.min(
            inicio + testimoniosPorPagina,
            total
        );

        const visibles = lista.slice(inicio, fin);

        const filtro = esMirada
            ? tematicaActiva
            : subdimensionActiva;

        const accionAnterior = esMirada
            ? 'miradas-anterior'
            : 'anterior';

        const accionSiguiente = esMirada
            ? 'miradas-siguiente'
            : 'siguiente';

        const accionLimpiar = esMirada
            ? 'limpiar-tematica'
            : 'limpiar-subdimension';

        return `

            <section class="rv2-testimonios
                ${esMirada ? 'ev2-testimonios-miradas' : ''}">

                <h3>${esc(titulo)}</h3>

                <p>${esc(categoria)}</p>

                ${filtro ? `

                    <button
                        type="button"
                        class="ev2-ver-dimension"
                        data-accion="${accionLimpiar}"
                    >
                        ${esMirada
                            ? 'Ver todos los testimonios de la mirada'
                            : 'Ver todos los testimonios de la dimensión'}
                    </button>

                ` : ''}

                ${total ? `

                    <div class="rv2-testimonios-grid">

                        ${visibles.map(t => `

                            <article class="rv2-testimonio">

                                <span
                                    class="rv2-comillas"
                                    aria-hidden="true"
                                >“</span>

                                <p>
                                    ${esc(t.transcripcion)}
                                </p>

                            </article>

                        `).join('')}

                    </div>

                    <div class="rv2-paginacion">

                        <button
                            type="button"
                            data-accion="${accionAnterior}"
                            aria-label="Testimonios anteriores"
                            ${paginaActual === 0
                                ? 'disabled'
                                : ''}
                        >
                            ←
                        </button>

                        <span>
                            ${inicio + 1}–${fin} de ${total}
                        </span>

                        <button
                            type="button"
                            data-accion="${accionSiguiente}"
                            aria-label="Testimonios siguientes"
                            ${paginaActual >= maxPagina
                                ? 'disabled'
                                : ''}
                        >
                            →
                        </button>

                    </div>

                ` : `

                    <p class="rv2-empty">
                        No se encontraron testimonios asociados.
                    </p>

                `}

            </section>
        `;
    }

    function testimonios() {

        const nombre = subdimensionActiva

            ? nombreSubdimension(subdimensionActiva)

            : dimensionActiva

                ? nombreDimension(dimensionActiva)

                : '';

        return tarjetasTestimonios(
            obtenerTestimonios(),
            'Testimonios de estudiantes',
            nombre,
            'dimension'
        );
    }

    function testimoniosMiradas() {

        if (
            !miradaActiva ||
            miradaActiva === 'M04'
        ) {
            return '';
        }

        const nombre = tematicaActiva

            ? nombreTematica(tematicaActiva)

            : nombreMirada(miradaActiva);

        return tarjetasTestimonios(
            obtenerTestimoniosMiradas(),
            'Testimonios por ámbito de reflexión',
            nombre,
            'mirada'
        );
    }

    // ==========================================
    // INICIALIZAR GRÁFICOS
    // ==========================================

    function montarGraficos() {

        crearGrafico(
            'ev2-grafico-dimensiones',
            dimensionesVisibles(),
            'dimension'
        );

        crearGrafico(
            'ev2-grafico-subdimensiones',
            subdimensionesVisibles(),
            'subdimension'
        );

        if (instrumento !== 'reflexiones') return;

        crearGrafico(
            'ev2-grafico-perspectiva',
            perspectivasVisibles(),
            'perspectiva'
        );

        crearGrafico(
            'ev2-grafico-miradas',
            miradasVisibles(),
            'mirada'
        );

        if (miradaActiva !== 'M04') {

            crearGrafico(
                'ev2-grafico-tematicas',
                tematicasVisibles(),
                'tematica'
            );
        }
    }

    // ==========================================
    // RENDERIZADO GENERAL
    // ==========================================

    function render() {

        liberarGraficos();

        root.innerHTML = `

            <div class="ev2-contenido">

                ${indicadores()}

                <div class="ev2-pregunta">

                    <p class="section-label">
                        ${instrumento === 'recuerdos'
                            ? 'RECUERDOS DE LA EXPERIENCIA'
                            : 'NUEVAS MIRADAS Y REFLEXIONES'}
                    </p>

                    <p class="ev2-texto-pregunta">
                        ${esc(data.pregunta)}
                    </p>

                </div>

                ${cambioPerspectiva()}

                ${resultadosMiradas()}

                ${resultados()}

                <div id="ev2-testimonios">
                    ${testimonios()}
                </div>

                <p class="rv2-nota ev2-nota-final">

                    Base general:
                    ${esc(data.indicadores.estudiantes)}
                    respuestas.

                    Base del análisis por dimensiones:
                    ${esc(data.indicadores.aportes)}
                    respuestas.

                    Una respuesta puede estar asociada
                    a varias dimensiones y subdimensiones,
                    por lo que los porcentajes no necesariamente
                    suman 100%.

                </p>

            </div>
        `;

        montarGraficos();
    }

    // ==========================================
    // ACTUALIZACIÓN DE TESTIMONIOS
    // ==========================================

    function actualizarTestimonios() {

        const contenedor =
            document.getElementById('ev2-testimonios');

        if (contenedor) {
            contenedor.innerHTML = testimonios();
        }
    }

    function actualizarTestimoniosMiradas() {

        const contenedor =
            document.getElementById(
                'ev2-testimonios-miradas'
            );

        if (contenedor) {
            contenedor.innerHTML = testimoniosMiradas();
        }
    }

    // ==========================================
    // INTERACCIÓN CON CATEGORÍAS
    // ==========================================

    function seleccionarCategoria(tipo, id) {

        if (tipo === 'dimension') {

            dimensionActiva = id;
            subdimensionActiva = null;

            pagina = 0;

        } else if (tipo === 'subdimension') {

            subdimensionActiva =
                subdimensionActiva === id ? null : id;

            pagina = 0;

        } else if (tipo === 'mirada') {

            miradaActiva = id;
            tematicaActiva = null;

            paginaMiradas = 0;

        } else if (tipo === 'tematica') {

            tematicaActiva =
                tematicaActiva === id ? null : id;

            paginaMiradas = 0;

        } else {

            return;
        }

        render();
    }

    function restaurarFoco(tipo, id) {

        const elemento = Array.from(
            root.querySelectorAll('[data-tipo][data-id]')
        ).find(e =>
            e.dataset.tipo === tipo &&
            e.dataset.id === id
        );

        if (elemento) {
            elemento.focus({ preventScroll: true });
        }
    }

    // ==========================================
    // EVENTOS E INICIALIZACIÓN
    // ==========================================

    function iniciar() {

        root = document.getElementById('estudiantes-v2');

        if (!root) return;

        document.querySelectorAll(
            '[data-estudiantes-instrumento]'
        ).forEach(boton => {

            boton.addEventListener('click', () => {

                cargarInstrumento(
                    boton.dataset.estudiantesInstrumento
                );
            });
        });

        root.addEventListener('click', evento => {

            const categoria = evento.target.closest(
                '[data-tipo][data-id]'
            );

            if (categoria) {

                seleccionarCategoria(
                    categoria.dataset.tipo,
                    categoria.dataset.id
                );

                return;
            }

            const boton = evento.target.closest(
                '[data-accion]'
            );

            if (!boton || boton.disabled) return;

            const accion = boton.dataset.accion;

            if (accion === 'anterior') {

                pagina--;
                actualizarTestimonios();
            }

            if (accion === 'siguiente') {

                pagina++;
                actualizarTestimonios();
            }

            if (accion === 'limpiar-subdimension') {

                subdimensionActiva = null;
                pagina = 0;

                render();
            }

            if (accion === 'miradas-anterior') {

                paginaMiradas--;
                actualizarTestimoniosMiradas();
            }

            if (accion === 'miradas-siguiente') {

                paginaMiradas++;
                actualizarTestimoniosMiradas();
            }

            if (accion === 'limpiar-tematica') {

                tematicaActiva = null;
                paginaMiradas = 0;

                render();
            }
        });

        root.addEventListener('keydown', evento => {

            const elemento = evento.target.closest(
                '[data-tipo][data-id]'
            );

            if (
                elemento &&
                (
                    evento.key === 'Enter' ||
                    evento.key === ' '
                )
            ) {

                evento.preventDefault();

                const tipo = elemento.dataset.tipo;
                const id = elemento.dataset.id;

                seleccionarCategoria(tipo, id);

                restaurarFoco(tipo, id);
            }
        });

        cargarInstrumento('recuerdos');
    }

    if (document.readyState === 'loading') {

        document.addEventListener(
            'DOMContentLoaded',
            iniciar
        );

    } else {

        iniciar();
    }

})();
