(async function(){

    const root = document.getElementById('trayectoria-v2');

    if (!root) return;

    const esc = x => String(x).replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));

    const pct = x => Number(x).toLocaleString('es-CO', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1
    }) + '%';

    let data, moment, dim, sub, page = 0;
    let charts = [], pending = [];

    // =============================================
    // CARGAR DATOS
    // =============================================

    try {
        const r = await fetch('data/mediadores-cartografia-v2.json');

        if (!r.ok) throw Error(r.status);

        data = await r.json();

    } catch(e) {

        root.textContent =
            'No fue posible cargar la cartografía de mediadores.';

        return;
    }

    data.componentes = [
        '1er contacto',
        'Antes',
        'Durante',
        'Inmediato',
        'Largo plazo'
    ];

    moment = data.componentes[0];

    // =============================================
    // NAVEGACIÓN DEL RECORRIDO
    // =============================================

    function nav() {

        return `
            <div class="tv2-nav">
                <div class="tv2-nav-group">

                    <p>Recorrido de la experiencia</p>

                    <div class="tv2-steps"
                         style="--steps:${data.componentes.length}">

                        ${data.componentes.map((m, i) => `
                            <button type="button"
                                class="tv2-step ${m === moment ? 'active' : ''}"
                                aria-pressed="${m === moment}"
                                data-moment="${esc(m)}">

                                <i></i>

                                <small>
                                    ${String(i + 1).padStart(2, '0')}
                                </small>

                                <span>${esc(m)}</span>

                            </button>
                        `).join('')}

                    </div>
                </div>
            </div>
        `;
    }

    // =============================================
    // LEYENDAS
    // =============================================

    function legend(color) {

        return `
            <div class="tv2-legend">
                <span>
                    <i style="background:${color}"></i>
                    Identificada
                </span>
                <span>
                    <i style="background:#e3dfe7"></i>
                    No identificada
                </span>
            </div>
        `;
    }

    // =============================================
    // GRÁFICOS ECHARTS
    // =============================================

    function chart(id, rows, key, label, value, selected, color, select) {

        const el = root.querySelector('#' + id);

        if (!rows.length) {
            el.textContent = 'No hay categorías identificadas.';
            return;
        }

        el.style.height =
            Math.max(175, rows.length * 72 + 55) + 'px';

        const names = rows.map(r => r[label]);

        const vals = rows.map(r =>
            Math.round(r[value] * 10) / 10
        );

        const short = v => v < 18;

        let ch;

        try {

            ch = echarts.init(el);

            ch.setOption({

                animation: false,

                grid: {
                    left: '41%',
                    right: '9%',
                    top: 12,
                    bottom: 38
                },

                tooltip: {
                    trigger: 'axis',
                    axisPointer: {
                        type: 'shadow'
                    },
                    confine: true,

                    formatter: ps => {

                        const i = ps?.[0]?.dataIndex;

                        if (!rows[i]) return '';

                        return '<strong>' + esc(names[i]) +
                            '</strong><br>Identificada: ' +
                            pct(vals[i]) +
                            ' (' + rows[i].frecuencia + ' aportes)' +
                            '<br>No identificada: ' +
                            pct(100 - vals[i]);

                    }
                },

                xAxis: {
                    type: 'value',
                    min: 0,
                    max: 100,
                    interval: 25,

                    axisLabel: {
                        formatter: '{value}%',
                        color: '#777'
                    },

                    splitLine: {
                        lineStyle: {
                            type: 'dashed',
                            color: '#dedbe3'
                        }
                    }
                },

                yAxis: {
                    type: 'category',
                    inverse: true,
                    data: names,

                    axisTick: {
                        show: false
                    },

                    axisLine: {
                        show: false
                    },

                    triggerEvent: true,

                    axisLabel: {

                        interval: 0,
                        width: Math.max(75, el.clientWidth * .36),
                        overflow: 'break',
                        fontSize: 12,
                        color: '#514959',

                        formatter: n =>
                            rows[names.indexOf(n)]?.[key] === selected
                                ? '{sel|' + n + '}'
                                : n,

                        rich: {
                            sel: {
                                color: '#503477',
                                fontWeight: 'bold',
                                backgroundColor: '#eee8f5',
                                padding: 4,
                                width: Math.max(65, el.clientWidth * .34),
                                overflow: 'break'
                            }
                        }
                    }
                },

                series: [

                    {
                        name: 'Identificada',
                        type: 'bar',
                        stack: 'total',
                        barMaxWidth: 32,

                        data: vals.map((v, i) => ({

                            value: v,

                            itemStyle: {
                                color: rows[i][key] === selected
                                    ? (color === '#edca56'
                                        ? '#d5aa31'
                                        : '#503477')
                                    : color
                            },

                            label: {
                                position: short(v)
                                    ? 'right'
                                    : 'inside',

                                color: short(v)
                                    ? '#503477'
                                    : color === '#edca56'
                                        ? '#463700'
                                        : '#fff'
                            }
                        })),

                        label: {
                            show: true,
                            formatter: p => pct(p.value),
                            fontSize: 12,
                            fontWeight: 'bold'
                        }
                    },

                    {
                        name: 'No identificada',
                        type: 'bar',
                        stack: 'total',
                        barMaxWidth: 32,

                        itemStyle: {
                            color: '#e3dfe7'
                        },

                        data: vals.map(v => ({

                            value: Math.round((100 - v) * 10) / 10,

                            label: {
                                position: short(100 - v)
                                    ? 'right'
                                    : 'inside'
                            }
                        })),

                        label: {
                            show: true,
                            formatter: p => pct(p.value),
                            fontSize: 12,
                            color: '#423b4b'
                        }
                    }
                ]
            });

            ch.on('click', p => {

                const i = p.componentType === 'yAxis'
                    ? names.indexOf(p.value)
                    : p.dataIndex;

                if (rows[i]) {
                    select(rows[i][key]);
                }
            });

            charts.push(ch);

        } catch(error) {

            console.warn('ECharts mediadores:', error);

            try {
                ch?.dispose();
            } catch (_) {}

            // Alternativa si ECharts no carga

            el.style.height = 'auto';

            const w = 620;
            const left = 245;
            const plot = 340;
            const h = rows.length * 72 + 42;

            const svg = `
                <svg viewBox="0 0 ${w} ${h}"
                     width="100%"
                     role="img"
                     aria-label="Gráfico de porcentajes">

                    ${[0,25,50,75,100].map(v => `
                        <line
                            x1="${left + plot * v / 100}"
                            y1="4"
                            x2="${left + plot * v / 100}"
                            y2="${h - 30}"
                            stroke="#dedbe3"
                            stroke-dasharray="4 3"/>

                        <text
                            x="${left + plot * v / 100}"
                            y="${h - 9}"
                            text-anchor="middle"
                            font-size="12"
                            fill="#777">
                            ${v}%
                        </text>
                    `).join('')}

                    ${rows.map((r, i) => {

                        const v = vals[i];
                        const y = i * 72 + 12;
                        const active = r[key] === selected;

                        const lines = [];
                        let line = '';

                        for (const word of names[i].split(' ')) {

                            if (line && (line + ' ' + word).length > 34) {
                                lines.push(line);
                                line = word;
                            } else {
                                line += (line ? ' ' : '') + word;
                            }
                        }

                        if (line) lines.push(line);

                        return `
                            <g tabindex="0"
                               role="button"
                               data-chart-index="${i}"
                               style="cursor:pointer">

                                ${active ? `
                                    <rect x="0" y="${y - 4}"
                                          width="236" height="62"
                                          rx="5" fill="#eee8f5"/>
                                ` : ''}

                                <text
                                    x="230"
                                    y="${y + 16 - (lines.length - 1) * 7}"
                                    text-anchor="end"
                                    font-size="12"
                                    fill="#503477"
                                    font-weight="${active ? 'bold' : 'normal'}">

                                    ${lines.map((l, j) => `
                                        <tspan x="230" dy="${j ? 15 : 0}">
                                            ${esc(l)}
                                        </tspan>
                                    `).join('')}

                                </text>

                                <rect x="${left}" y="${y}"
                                    width="${plot}" height="30"
                                    fill="#e3dfe7"/>

                                <rect x="${left}" y="${y}"
                                    width="${plot * v / 100}"
                                    height="30"
                                    fill="${active
                                        ? color === '#edca56'
                                            ? '#d5aa31'
                                            : '#503477'
                                        : color}"/>

                                <text
                                    x="${left + plot * (v < 18
                                        ? v / 100 + .015
                                        : v / 200)}"
                                    y="${y + 20}"
                                    text-anchor="${v < 18 ? 'start' : 'middle'}"
                                    font-size="12"
                                    font-weight="bold"
                                    fill="${v < 18 || color === '#edca56'
                                        ? '#503477' : 'white'}">
                                    ${pct(v)}
                                </text>

                                <text
                                    x="${v > 82
                                        ? left + plot
                                        : left + plot * (100 + v) / 200}"
                                    y="${v > 82 ? y + 46 : y + 20}"
                                    text-anchor="${v > 82 ? 'end' : 'middle'}"
                                    font-size="12"
                                    fill="#423b4b">
                                    ${pct(100 - v)}
                                </text>

                            </g>
                        `;

                    }).join('')}

                </svg>
            `;

            el.innerHTML = svg;

            el.querySelectorAll('[data-chart-index]').forEach(g => {

                const activate = () =>
                    select(rows[Number(g.dataset.chartIndex)][key]);

                g.addEventListener('click', activate);

                g.addEventListener('keydown', e => {

                    if (e.key === 'Enter' || e.key === ' ') {

                        e.preventDefault();
                        activate();

                    }
                });
            });
        }
    }

    // =============================================
    // REDIMENSIONAR GRÁFICOS
    // =============================================

    function showCharts() {

        if (!root.clientWidth) return;

        if (pending.length) {

            const work = pending;

            pending = [];

            work.forEach(fn => {

                try {
                    fn();
                } catch(e) {
                    console.error('Gráfico mediadores:', e);
                }

            });

        } else {

            charts.forEach(c => c.resize());

        }
    }

    if (typeof ResizeObserver !== 'undefined') {

        const observer = new ResizeObserver(showCharts);

        observer.observe(root);
    }

    window.addEventListener('resize', showCharts);

    // =============================================
    // CONSTRUIR VISUALIZACIÓN
    // =============================================

    function render() {

        charts.forEach(c => c.dispose());

        charts = [];
        pending = [];

        const a = data.aportes.filter(x =>
            x.momento === moment
        );

        // Calcular dimensiones

        const ds = data.dimensiones.map(d => {

            const frecuencia = a.filter(x =>
                x.dimensiones.includes(d.id)
            ).length;

            return {
                id_dimension: d.id,
                dimension: d.nombre,
                frecuencia,
                porcentaje: a.length
                    ? 100 * frecuencia / a.length
                    : 0
            };

        }).filter(x => x.frecuencia > 0)
          .sort((a, b) => b.frecuencia - a.frecuencia);

        if (!ds.some(x => x.id_dimension === dim)) {

            dim = ds[0]?.id_dimension;
            sub = null;
            page = 0;
        }

        // Calcular subdimensiones

        const inDim = a.filter(x =>
            x.dimensiones.includes(dim)
        );

        const ss = data.subdimensiones
            .filter(s => s.dimension === dim)
            .map(s => {

                const frecuencia = inDim.filter(x =>
                    x.subdimensiones.includes(s.id)
                ).length;

                return {
                    id_subdimension: s.id,
                    subdimension: s.nombre,
                    frecuencia,
                    porcentaje_dentro_dimension: inDim.length
                        ? 100 * frecuencia / inDim.length
                        : 0
                };

            }).filter(x => x.frecuencia > 0)
              .sort((a, b) => b.frecuencia - a.frecuencia);

        // Filtrar testimonios

        const quotes = a.filter(x =>
            x.dimensiones.includes(dim) &&
            (!sub || x.subdimensiones.includes(sub))
        );

        const title = data.dimensiones.find(x =>
            x.id === dim
        )?.nombre || '';

        const subtitle = data.subdimensiones.find(x =>
            x.id === sub
        )?.nombre;

        // Indicadores

        const cards = [
            [
                new Set(a.map(x => x.mediador)).size,
                'Mediadores con aportes'
            ],
            [
                a.length,
                'Aportes analizados'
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

        root.innerHTML = nav() + `

            <div class="tv2-kpis">

                ${cards.map(([n, l]) => `
                    <div>
                        <strong>${n}</strong>
                        <span>${l}</span>
                    </div>
                `).join('')}

            </div>

            <h3>${esc(moment)}</h3>

            <h2 class="tv2-results">
                Resultados por momento
            </h2>

            <p class="tv2-note">
                Selecciona una dimensión o subdimensión
                para explorar los testimonios asociados.
            </p>

            <div class="tv2-grid">

                <section>

                    <h3>Dimensiones</h3>

                    ${legend('#765297')}

                    <div id="tv2-dims"
                         class="tv2-chart"></div>

                    <p class="tv2-note">
                        El porcentaje se calcula dividiendo
                        los aportes asociados a cada dimensión
                        entre el total de aportes del momento.
                    </p>

                </section>

                <section>

                    <h3>Subdimensiones</h3>

                    <p>
                        <strong>${esc(title)}</strong>
                    </p>

                    ${legend('#edca56')}

                    <div id="tv2-subs"
                         class="tv2-chart"></div>

                    <p class="tv2-note">
                        El porcentaje se calcula dividiendo
                        los aportes asociados a cada subdimensión
                        entre el total de aportes de la dimensión
                        seleccionada.
                    </p>

                </section>

            </div>

            <section class="tv2-test">

                <h3>Testimonios de mediadores</h3>

                <p>
                    ${esc(title + (subtitle
                        ? ' · ' + subtitle
                        : ''))}
                </p>

                ${sub ? `
                    <button id="tv2-reset">
                        Ver toda la dimensión
                    </button>
                ` : ''}

                <div class="tv2-quotes">

                    ${quotes.slice(page * 3, page * 3 + 3)
                        .map(q => `

                            <blockquote>
                                <b>“</b>
                                <p>${esc(q.texto)}</p>
                            </blockquote>

                        `).join('')}

                </div>

                ${quotes.length ? `

                    <div class="tv2-pager">

                        <button id="tv2-prev"
                            ${page === 0 ? 'disabled' : ''}>
                            ←
                        </button>

                        ${page * 3 + 1}–${Math.min(
                            page * 3 + 3,
                            quotes.length
                        )} de ${quotes.length}

                        <button id="tv2-next"
                            ${(page + 1) * 3 >= quotes.length
                                ? 'disabled' : ''}>
                            →
                        </button>

                    </div>

                ` : '<p>No hay testimonios asociados.</p>'}

            </section>
        `;

        // =============================================
        // EVENTOS Y FILTROS
        // =============================================

        root.querySelectorAll('[data-moment]').forEach(b => {

            b.onclick = () => {

                moment = b.dataset.moment;
                dim = null;
                sub = null;
                page = 0;

                render();

            };
        });

        pending = [

            () => chart(
                'tv2-dims',
                ds,
                'id_dimension',
                'dimension',
                'porcentaje',
                dim,
                '#765297',
                code => {

                    dim = code;
                    sub = null;
                    page = 0;

                    render();

                }
            ),

            () => chart(
                'tv2-subs',
                ss,
                'id_subdimension',
                'subdimension',
                'porcentaje_dentro_dimension',
                sub,
                '#edca56',
                code => {

                    sub = code;
                    page = 0;

                    render();

                }
            )

        ];

        root.querySelector('#tv2-reset')
            ?.addEventListener('click', () => {

                sub = null;
                page = 0;
                render();

            });

        root.querySelector('#tv2-prev')
            ?.addEventListener('click', () => {

                page--;
                render();

            });

        root.querySelector('#tv2-next')
            ?.addEventListener('click', () => {

                page++;
                render();

            });

        showCharts();
    }

    render();

})();
