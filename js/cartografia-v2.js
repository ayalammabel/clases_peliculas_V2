let cv2Data, cv2Dim, cv2Sub, cv2Moment, cv2Quote = 0;

// ==========================================
// INDICADORES GENERALES
// ==========================================

async function initializeCartografiaV2() {

    try {

        cv2Data = await loadJSON(
            'data/docentes-cartografia-v2.json'
        );

        const rows = cv2Data.aportes;

        const cards = [
            [
                new Set(rows.map(r => r.docente)).size,
                'Docentes con aportes'
            ],
            [rows.length, 'Aportes analizados'],
            [5, 'Dimensiones'],
            [17, 'Subdimensiones']
        ];

        document.getElementById(
            'cartografia-v2-indicadores'
        ).innerHTML = cards.map(([n, l]) => `
            <div>
                <strong>${n}</strong>
                <span>${l}</span>
            </div>
        `).join('');

        renderCartografiaV2();

    } catch (e) {

        document.getElementById(
            'story-chapter'
        ).textContent =
            'No fue posible cargar los datos de cartografía.';

        console.error(e);
    }
}

// ==========================================
// FORMATO DE PORCENTAJES
// ==========================================

function cv2Pct(p) {

    return p.toLocaleString('es-CO', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1
    }) + '%';
}

// ==========================================
// BARRAS APILADAS AL 100%
// ==========================================

function cv2Bar(name, n, total, code, selected, kind) {

    const p = total
        ? Math.round(n / total * 10000) / 100
        : 0;

    const q = 100 - p;

    const small = p < 18;
    const otherSmall = q < 18;

    return `
        <button
            type="button"
            class="cv2-row ${selected ? 'is-selected' : ''}"
            data-${kind}="${code}"
            aria-pressed="${selected}"
            aria-label="${escapeHTML(name)}:
                identificada ${cv2Pct(p)},
                no identificada ${cv2Pct(q)}"
        >

            <span class="cv2-label">
                ${escapeHTML(name)}
                ${small ? ' · ' + cv2Pct(p) : ''}
                ${otherSmall
                    ? ' · No identificada: ' + cv2Pct(q)
                    : ''}
            </span>

            <span class="cv2-bar">

                <span
                    class="cv2-yes"
                    style="width:${p}%"
                >
                    ${small ? '' : cv2Pct(p)}
                </span>

                <span
                    class="cv2-no"
                    style="width:${q}%"
                >
                    ${otherSmall ? '' : cv2Pct(q)}
                </span>

            </span>

        </button>
    `;
}

// ==========================================
// VISUALIZACIÓN DE LA CARTOGRAFÍA
// ==========================================

function renderCartografiaV2() {

    if (!cv2Data) return;

    const root = document.getElementById(
        'story-chapter'
    );

    const moment = MOMENTOS_RECORRIDO[
        recorridoMomentIndex
    ];

    const rows = cv2Data.aportes.filter(
        r => r.momento === moment.key
    );

    // Dimensiones con aportes identificados

    const dims = cv2Data.dimensiones.filter(
        d => d.id.startsWith('D') &&
        rows.some(
            r => r.dimensiones.includes(d.id)
        )
    );

    // Categorías adicionales con aportes identificados

    const comps = cv2Data.dimensiones.filter(
        d => d.id.startsWith('C') &&
        rows.some(
            r => r.dimensiones.includes(d.id)
        )
    );

    // Conteo de aportes por dimensión

    const count = d => rows.filter(
        r => r.dimensiones.includes(d)
    ).length;

    // Selección inicial al cambiar de momento

    if (cv2Moment !== moment.key) {

        cv2Moment = moment.key;

        cv2Dim = [...dims].sort(
            (a, b) => count(b.id) - count(a.id)
        )[0].id;

        cv2Sub = null;
        cv2Quote = 0;
    }

    const chosen = cv2Data.dimensiones.find(
        d => d.id === cv2Dim
    );

    const inDim = rows.filter(
        r => r.dimensiones.includes(cv2Dim)
    );

    // Subdimensiones con frecuencia superior a cero

    const subs = cv2Data.subdimensiones.filter(
        s => s.dimension === cv2Dim &&
        inDim.some(
            r => r.subdimensiones.includes(s.id)
        )
    );

    // Testimonios asociados a la selección

    const quotes = inDim.filter(
        r => !cv2Sub ||
        r.subdimensiones.includes(cv2Sub)
    );

    cv2Quote = Math.min(
        cv2Quote,
        Math.max(0, quotes.length - 1)
    );

    const quote = quotes[cv2Quote];

    // Leyenda

    const legend = `
        <div class="cv2-legend">
            <span>
                <i></i> Identificada
            </span>
            <span>
                <i></i> No identificada
            </span>
        </div>
    `;

    // Escala porcentual

    const axis = `
        <div class="cv2-axis">
            <span>0%</span>
            <span>25%</span>
            <span>50%</span>
            <span>75%</span>
            <span>100%</span>
        </div>
    `;

    // ==========================================
    // CONSTRUCCIÓN DE LA VISUALIZACIÓN
    // ==========================================

    root.innerHTML = `

        <header>

            <p class="story-small-label">
                ${moment.key}
            </p>

            <h2>Resultados por momento</h2>

            <p>
                ${escapeHTML(moment.intro)}
                Base: ${rows.length} aportes.
            </p>

        </header>

        <div class="cv2-grid">

            <!-- GRÁFICO IZQUIERDO -->

            <section class="cv2-main">

                <h3>Dimensiones</h3>

                ${legend}

                <div class="cv2-bars">

                    ${[...dims, ...comps].map(d =>
                        cv2Bar(
                            d.nombre,
                            count(d.id),
                            rows.length,
                            d.id,
                            cv2Dim === d.id,
                            'dim'
                        )
                    ).join('')}

                </div>

                ${axis}

                <p class="cv2-note">
                    Clasificación múltiple: cada barra
                    representa el 100% de los aportes
                    del momento. Los aportes pueden estar
                    asociados a más de una dimensión.
                    Las tres categorías adicionales se
                    aplicaron a aportes inicialmente
                    no clasificados.
                </p>

            </section>

            <!-- GRÁFICO DERECHO -->

            <section class="cv2-detail">

                <h3>
                    ${subs.length
                        ? 'Subdimensiones'
                        : 'Detalle'}
                </h3>

                <p>
                    <strong>
                        ${escapeHTML(chosen.nombre)}
                    </strong>
                </p>

                <p>
                    Base: ${inDim.length} aportes
                    asociados a esta
                    ${cv2Dim.startsWith('D')
                        ? 'dimensión'
                        : 'categoría'}.
                </p>

                ${subs.length

                    ? legend +

                    subs.map(s =>
                        cv2Bar(
                            s.nombre,
                            inDim.filter(
                                r => r.subdimensiones.includes(s.id)
                            ).length,
                            inDim.length,
                            s.id,
                            cv2Sub === s.id,
                            'sub'
                        )
                    ).join('') +

                    axis

                    : '<p class="cv2-note">Consulta los testimonios asociados.</p>'

                }

                <!-- TESTIMONIOS -->

                <div class="story-testimonios">

                    <p class="story-testimonio-label">
                        TESTIMONIOS DE DOCENTES
                    </p>

                    ${cv2Sub
                        ? `
                            <button
                                type="button"
                                class="cv2-reset"
                            >
                                Ver toda la dimensión
                            </button>
                        `
                        : ''
                    }

                    ${quote

                        ? `

                            <blockquote class="story-testimonio-quote">

                                <p class="story-testimonio-texto">
                                    “${escapeHTML(quote.texto)}”
                                </p>

                                <footer class="story-testimonio-id">
                                    Docente ${quote.docente}
                                    · Aporte ${quote.id}
                                </footer>

                            </blockquote>

                            <div class="story-testimonio-controls">

                                <button
                                    class="story-testimonio-prev"
                                    type="button"
                                    ${cv2Quote === 0
                                        ? 'disabled'
                                        : ''}
                                >
                                    ←
                                </button>

                                <span class="story-testimonio-counter">
                                    ${cv2Quote + 1} de ${quotes.length}
                                </span>

                                <button
                                    class="story-testimonio-next"
                                    type="button"
                                    ${cv2Quote === quotes.length - 1
                                        ? 'disabled'
                                        : ''}
                                >
                                    →
                                </button>

                            </div>

                        `

                        : '<p>No hay testimonios asociados.</p>'

                    }

                </div>

            </section>

        </div>
    `;

    // ==========================================
    // SELECCIÓN DE DIMENSIONES
    // ==========================================

    root.querySelectorAll('[data-dim]').forEach(b => {

        b.onclick = () => {

            cv2Dim = b.dataset.dim;
            cv2Sub = null;
            cv2Quote = 0;

            renderCartografiaV2();
        };

    });

    // ==========================================
    // SELECCIÓN DE SUBDIMENSIONES
    // ==========================================

    root.querySelectorAll('[data-sub]').forEach(b => {

        b.onclick = () => {

            cv2Sub = b.dataset.sub;
            cv2Quote = 0;

            renderCartografiaV2();
        };

    });

    // ==========================================
    // NAVEGACIÓN ENTRE TESTIMONIOS
    // ==========================================

    root.querySelector('.cv2-reset')
        ?.addEventListener('click', () => {

            cv2Sub = null;
            cv2Quote = 0;

            renderCartografiaV2();
        });

    root.querySelector('.story-testimonio-prev')
        ?.addEventListener('click', () => {

            cv2Quote--;

            renderCartografiaV2();
        });

    root.querySelector('.story-testimonio-next')
        ?.addEventListener('click', () => {

            cv2Quote++;

            renderCartografiaV2();
        });
}

// ==========================================
// GRÁFICOS ESTADÍSTICOS CON ECHARTS
// ==========================================

const cv2Charts = [];

function cv2DisposeCharts() {

    cv2Charts.forEach(item => {

        item.observer?.disconnect();
        item.chart.dispose();

    });

    cv2Charts.length = 0;
}

function cv2Echart(section, color) {

    if (!section || typeof echarts === 'undefined') {
        return;
    }

    const buttons = Array.from(
        section.querySelectorAll('.cv2-row')
    );

    if (!buttons.length) return;

    // Recuperar los datos ya calculados

    const data = buttons.map(button => {

        const yes = button.querySelector('.cv2-yes');

        const p = parseFloat(yes.style.width) || 0;

        const code =
            button.dataset.dim || button.dataset.sub;

        const category =
            cv2Data.dimensiones.find(d => d.id === code) ||
            cv2Data.subdimensiones.find(s => s.id === code);

        return {
            name: category.nombre,
            yes: p,
            no: Math.round((100 - p) * 100) / 100,
            selected: button.classList.contains('is-selected'),
            button: button
        };

    });

    // Orden descendente por porcentaje identificado

    data.sort((a, b) => b.yes - a.yes);

    // Crear contenedor del gráfico

    const container = document.createElement('div');

    container.className = 'cv2-echart';

    container.style.height =
        Math.max(220, data.length * 66 + 65) + 'px';

    buttons[0].before(container);

    const selectedColor = color;

    // Inicializar ECharts

    const chart = echarts.init(
        container,
        null,
        { renderer: 'svg' }
    );

    try {

        chart.setOption({

            animation: true,

            animationDuration: 350,

            textStyle: {
                fontFamily:
                    'system-ui, Arial, sans-serif',
                fontSize: 12,
                color: '#453D50'
            },

            grid: {
                top: 15,
                bottom: 38,
                left: 10,
                right: 18,
                containLabel: true
            },

            tooltip: {
                trigger: 'axis',

                axisPointer: {
                    type: 'shadow',
                    shadowStyle: {
                        color: 'rgba(121,85,157,0.07)'
                    }
                },

                confine: true,

                formatter: function(params) {

                    const item = data[params[0].dataIndex];

                    return `
                        <strong>
                            ${escapeHTML(item.name)}
                        </strong>
                        <br>
                        Identificada: ${cv2Pct(item.yes)}
                        <br>
                        No identificada: ${cv2Pct(item.no)}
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

                data: data.map(d => d.name),

                axisTick: {
                    show: false
                },

                axisLine: {
                    show: false
                },

                axisLabel: {

                    interval: 0,

                    width: Math.max(
                        105,
                        Math.min(
                            175,
                            container.clientWidth * 0.35
                        )
                    ),

                    overflow: 'break',

                    lineHeight: 15,

                    fontSize: 11,

                    margin: 10,

                    color: '#453D50',

                    formatter: function(value, index) {

                        const item = data[index];

                        // Mostrar porcentajes pequeños
                        // junto al nombre de la categoría

                        if (item.yes < 20) {

                            return value + '\n' +
                                cv2Pct(item.yes);
                        }

                        if (item.no < 20) {

                            return value + '\n' +
                                'No: ' + cv2Pct(item.no);
                        }

                        return value;
                    }
                }
            },

            series: [

                // PORCENTAJE IDENTIFICADO

                {
                    name: 'Identificada',

                    type: 'bar',

                    stack: 'total',

                    barMaxWidth: 30,

                    data: data.map(d => ({

                        value: d.yes,

                        itemStyle: {
                            color: selectedColor,
                            opacity: d.selected ? 1 : 0.85
                        }
                    })),

                    label: {

                        show: true,

                        position: 'inside',

                        fontSize: 11,

                        fontWeight: 600,

                        color: color === '#EAC64D'
                            ? '#453718'
                            : '#FFFFFF',

                        formatter: function(p) {

                            return p.value >= 20
                                ? cv2Pct(p.value)
                                : '';
                        }
                    }
                },

                // PORCENTAJE NO IDENTIFICADO

                {
                    name: 'No identificada',

                    type: 'bar',

                    stack: 'total',

                    barMaxWidth: 30,

                    itemStyle: {
                        color: '#E4E1E8'
                    },

                    data: data.map(d => d.no),

                    label: {

                        show: true,

                        position: 'inside',

                        fontSize: 11,

                        color: '#453D50',

                        formatter: function(p) {

                            return p.value >= 20
                                ? cv2Pct(p.value)
                                : '';
                        }
                    }
                }
            ]
        });

        // Selección de dimensiones y subdimensiones

        chart.on('click', function(params) {

            if (
                params.componentType === 'series' &&
                data[params.dataIndex]
            ) {

                data[params.dataIndex].button.click();

            }
        });

        // Ocultar las barras anteriores
        // únicamente cuando ECharts funcione

        buttons.forEach(button => {

            button.style.display = 'none';

        });

        const axis = section.querySelector('.cv2-axis');

        if (axis) {
            axis.style.display = 'none';
        }

        // Adaptación al ancho disponible

        const observer = new ResizeObserver(() => {

            chart.resize();

        });

        observer.observe(container);

        cv2Charts.push({
            chart,
            observer
        });

    } catch (error) {

        chart.dispose();

        container.remove();

        console.error(
            'Error en ECharts:',
            error
        );
    }
}

// ==========================================
// REUTILIZAR LA VISUALIZACIÓN EXISTENTE
// ==========================================

const renderCartografiaOriginal = renderCartografiaV2;

renderCartografiaV2 = function() {

    cv2DisposeCharts();

    renderCartografiaOriginal();

    // Ubicar los testimonios debajo de ambos gráficos

    const grid = document.querySelector('.cv2-grid');

    const testimonios = document.querySelector(
        '.cv2-detail .story-testimonios'
    );

    if (grid && testimonios) {

        grid.appendChild(testimonios);

    }

    cv2Echart(
        document.querySelector('.cv2-main'),
        '#79559D'
    );

    cv2Echart(
        document.querySelector('.cv2-detail'),
        '#EAC64D'
    );
};
