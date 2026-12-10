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
            [cv2Data.dimensiones.length, 'Dimensiones'],
            [cv2Data.subdimensiones.length, 'Subdimensiones']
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

    const p = total ? (n / total) * 100 : 0;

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

    // Actualizar indicadores según el momento seleccionado

    const cards = [
        [
            new Set(rows.map(r => r.docente)).size,
            'Docentes con aportes'
        ],
        [
            rows.length,
            'Aportes analizados'
        ],
        [
            cv2Data.dimensiones.length,
            'Dimensiones'
        ],
        [
            cv2Data.subdimensiones.length,
            'Subdimensiones'
        ]
    ];
    
    document.getElementById('cartografia-v2-indicadores').innerHTML =
        cards.map(([n, l]) => `
            <div>
                <strong>${n}</strong>
                <span>${l}</span>
            </div>
        `).join('');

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

    const quotesPerPage = 3;

    const visibleQuotes = quotes.slice(
        cv2Quote,
        cv2Quote + quotesPerPage
    );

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

            <p>
                ${escapeHTML(moment.intro)}
            </p>

            <h2>Resultados por momento</h2>

            <p class="cv2-instruction">
                Selecciona una dimensión o subdimensión para explorar los testimonios asociados.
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
                    El porcentaje se calcula dividiendo el número de
                    aportes asociados a cada dimensión entre el total
                    de aportes del momento seleccionado.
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

                    axis + `
                        <p class="cv2-note">
                            El porcentaje se calcula dividiendo el número de
                            aportes asociados a cada subdimensión entre el
                            total de aportes de la dimensión seleccionada.
                        </p>
                    `

                    : '<p class="cv2-note">Consulta los testimonios asociados.</p>'

                }

                <!-- TESTIMONIOS -->

                <div class="story-testimonios">

                    <p class="story-testimonio-label">TESTIMONIOS DE DOCENTES</p>

                    <div class="cv2-quote-context">
                        <span>
                            ${escapeHTML(chosen.nombre)}
                            ${cv2Sub ? ' · ' + escapeHTML(
                                cv2Data.subdimensiones.find(s => s.id === cv2Sub).nombre
                            ) : ''}
                        </span>
                    </div>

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

                    ${visibleQuotes.length
                    
                        ? `
                    
                            <div class="cv2-quotes-grid">
                    
                                ${visibleQuotes.map(item => `
                    
                                    <blockquote class="cv2-quote-card">
                    
                                        <span
                                            class="cv2-quote-mark"
                                            aria-hidden="true"
                                        >“</span>
                    
                                        <p>
                                            ${escapeHTML(item.texto)}
                                        </p>
                    
                                    </blockquote>
                    
                                `).join('')}
                    
                            </div>
                    
                            <div class="story-testimonio-controls">
                    
                                <button
                                    class="story-testimonio-prev"
                                    type="button"
                                    aria-label="Testimonios anteriores"
                                    ${cv2Quote === 0 ? 'disabled' : ''}
                                >
                                    ←
                                </button>
                    
                                <span class="story-testimonio-counter">
                    
                                    ${cv2Quote + 1}–${Math.min(
                                        cv2Quote + quotesPerPage,
                                        quotes.length
                                    )} de ${quotes.length}
                    
                                </span>
                    
                                <button
                                    class="story-testimonio-next"
                                    type="button"
                                    aria-label="Testimonios siguientes"
                                    ${cv2Quote + quotesPerPage >= quotes.length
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

            cv2Quote = Math.max(0, cv2Quote - 3);

            renderCartografiaV2();
        });

    root.querySelector('.story-testimonio-next')
        ?.addEventListener('click', () => {

            cv2Quote += 3;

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

    // Recuperar los datos calculados

    const data = buttons.map(button => {

        const yes = button.querySelector('.cv2-yes');

        const p = Math.round((parseFloat(yes.style.width) || 0) * 10) / 10;

        const code =
            button.dataset.dim || button.dataset.sub;

        const category =
            cv2Data.dimensiones.find(d => d.id === code) ||
            cv2Data.subdimensiones.find(s => s.id === code);

        return {
            name: category.nombre,
            yes: p,
            no: Math.round((100 - p) * 10) / 10,
            selected: button.classList.contains('is-selected'),
            button: button
        };

    });

    // Ordenar de mayor a menor porcentaje

    data.sort((a, b) => b.yes - a.yes);

    // Crear contenedor del gráfico

    const container = document.createElement('div');

    container.className = 'cv2-echart';

    container.style.height =
        Math.max(150, data.length * 66 + 65) + 'px';

    buttons[0].before(container);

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
                fontFamily: 'system-ui, Arial, sans-serif',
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

            // EJE HORIZONTAL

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

            // EJE VERTICAL

            yAxis: {

                type: 'category',

                inverse: true,

                data: data.map(d => ({
                    value: d.name,
                
                    textStyle: {
                        fontWeight: d.selected ? 700 : 400,
                
                        color: d.selected
                            ? (color === '#EAC64D' ? '#856514' : '#55347D')
                            : '#453D50',
                
                        backgroundColor: d.selected
                            ? (color === '#EAC64D' ? '#FFF5D6' : '#F0E8F6')
                            : 'transparent',
                
                        borderRadius: 4,
                
                        padding: d.selected ? [4, 6] : 0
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

                    color: '#453D50'
                }
            },

            // BARRAS APILADAS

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
                            color: d.selected
                                ? (color === '#EAC64D' ? '#E1B62D' : '#55347D')
                                : color,
                        
                            opacity: d.selected || !data.some(x => x.selected)
                                ? 1
                                : 0.55,
                        
                            borderColor: d.selected
                                ? (color === '#EAC64D' ? '#B38B16' : '#40225F')
                                : 'transparent',
                        
                            borderWidth: d.selected ? 1.5 : 0
                        },

                        label: {

                            show: true,

                            position: d.yes < 20
                                ? 'right'
                                : 'inside',

                            distance: 5,

                            fontSize: 11,

                            fontWeight: 600,

                            color: d.yes < 20
                                ? '#55347D'
                                : color === '#EAC64D'
                                    ? '#453718'
                                    : '#FFFFFF',

                            formatter: cv2Pct(d.yes)
                        }
                    }))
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

                    data: data.map(d => ({

                        value: d.no,

                        label: {

                            show: true,

                            position: d.no < 20
                                ? 'left'
                                : 'inside',

                            distance: 5,

                            fontSize: 11,

                            color: '#453D50',

                            formatter: cv2Pct(d.no)
                        }
                    }))
                }
            ]
        });

        // Seleccionar dimensión o subdimensión

        chart.on('click', function(params) {

            if (
                params.componentType === 'series' &&
                data[params.dataIndex]
            ) {

                data[params.dataIndex].button.click();

            }
        });

        // Ocultar gráficos anteriores

        buttons.forEach(button => {

            button.style.display = 'none';

        });

        const axis = section.querySelector('.cv2-axis');

        if (axis) {
            axis.style.display = 'none';
        }

        // Adaptar al tamaño de pantalla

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
