document.addEventListener('DOMContentLoaded', async () => {

    const root = document.getElementById('recomendaciones-v2');

    if (!root) return;

    const COLORS = {
        purple: '#765397',
        purpleDark: '#503477',
        purpleLight: '#eee8f5',
        yellow: '#edc74f',
        gray: '#e1dfe5',
        text: '#302b36',
        muted: '#777080'
    };

    let data;
    let selectedDimension = null;
    let selectedSubdimension = null;

    let dimensionChart = null;
    let subdimensionChart = null;

    function esc(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatPct(value) {
        return Number(value).toLocaleString('es-CO', {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1
        }) + '%';
    }

    try {

        const response = await fetch(
            'data/docentes-recomendaciones-v2.json'
        );

        if (!response.ok) {
            throw new Error(response.status);
        }

        data = await response.json();

    } catch (error) {

        console.error(
            'Error cargando recomendaciones:',
            error
        );

        root.innerHTML = `
            <p>No fue posible cargar las recomendaciones.</p>
        `;

        return;
    }

    function getDimensionName(id) {

        return data.dimensiones.find(
            d => d.id === id
        )?.nombre || id;

    }

    function getSubdimensionName(id) {

        return data.subdimensiones.find(
            s => s.id === id
        )?.nombre || id;

    }

    function getDimensions() {

        return data.resultados_dimensiones
            .map(d => ({
                ...d,
                nombre: getDimensionName(d.id_dimension)
            }))
            .sort((a, b) =>
                b.porcentaje - a.porcentaje
            );

    }

    function getSubdimensions() {

        return data.resultados_subdimensiones
            .filter(s =>
                s.id_dimension === selectedDimension
            )
            .map(s => ({
                ...s,
                nombre: getSubdimensionName(
                    s.id_subdimension
                )
            }))
            .sort((a, b) =>
                b.porcentaje - a.porcentaje
            );

    }

    const dimensions = getDimensions();

    selectedDimension =
        dimensions.find(d => d.frecuencia > 0)
            ?.id_dimension
        || dimensions[0]?.id_dimension;

    function indicators() {

        return `
            <div class="rv2-indicators">

                <div class="rv2-indicator">
                    <strong>${data.indicadores.docentes}</strong>
                    <span>Docentes con aportes</span>
                </div>

                <div class="rv2-indicator">
                    <strong>${data.indicadores.aportes}</strong>
                    <span>Recomendaciones analizadas</span>
                </div>

                <div class="rv2-indicator">
                    <strong>${data.dimensiones.length}</strong>
                    <span>Dimensiones</span>
                </div>

                <div class="rv2-indicator">
                    <strong>${data.subdimensiones.length}</strong>
                    <span>Subdimensiones</span>
                </div>

            </div>
        `;

    }

    function render() {

        root.innerHTML = `
            ${indicators()}

            <div class="rv2-question">

                <p class="rv2-label">
                    RECOMENDACIONES
                </p>

                <p>
                    ${esc(data.pregunta)}
                </p>

            </div>

            <h2 class="rv2-results-title">
                Resultados de las recomendaciones
            </h2>

            <p class="rv2-instruction">
                Selecciona una dimensión o subdimensión
                para explorar los testimonios asociados.
            </p>

            <div class="rv2-grid">

                <div class="rv2-card">

                    <h3>Dimensiones</h3>

                    <div
                        id="rv2-dim-chart"
                        class="rv2-chart"
                    ></div>

                    <p class="rv2-note">
                        El porcentaje se calcula dividiendo
                        las recomendaciones asociadas a cada
                        dimensión entre el total de
                        recomendaciones analizadas.
                    </p>

                </div>

                <div class="rv2-card">

                    <h3>Subdimensiones</h3>

                    <h4 id="rv2-subdimension-title"></h4>

                    <div
                        id="rv2-subdim-chart"
                        class="rv2-chart"
                    ></div>

                    <p class="rv2-note">
                        El porcentaje se calcula dividiendo
                        las recomendaciones asociadas a cada
                        subdimensión entre el total de
                        recomendaciones de la dimensión
                        seleccionada.
                    </p>

                </div>

            </div>

            <div class="rv2-card rv2-testimonies">

                <h3>Recomendaciones de docentes</h3>

                <div
                    id="rv2-testimony-filter"
                    class="rv2-filter"
                ></div>

                <div id="rv2-testimony-list"></div>

            </div>
        `;

        resizeAndDraw();

    }

    function chartOptions(rows, color, selectedId, idKey) {

        return {

            animationDuration: 350,

            textStyle: {
                fontFamily: 'inherit',
                color: COLORS.text
            },

            legend: {

                top: 5,

                icon: 'circle',

                data: [
                    'Identificada',
                    'No identificada'
                ]

            },

            tooltip: {

                trigger: 'axis',

                axisPointer: {
                    type: 'shadow'
                },

                formatter: params => {

                    const row = rows[params[0].dataIndex];

                    const total =
                        row.total_transcripciones
                        ?? row.total_dimension
                        ?? 0;

                    return `
                        <strong>${esc(row.nombre)}</strong>
                        <br>
                        Identificada: ${formatPct(row.porcentaje)}
                        <br>
                        No identificada: ${formatPct(100 - row.porcentaje)}
                        <br>
                        Recomendaciones: ${row.frecuencia} de ${total}
                    `;

                }

            },

            grid: {

                top: 55,
                bottom: 35,
                left: 12,
                right: 28,

                containLabel: true

            },

            xAxis: {

                type: 'value',

                min: 0,
                max: 100,
                interval: 25,

                axisLabel: {

                    color: COLORS.muted,
                    formatter: '{value}%'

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

                data: rows.map(r => r.nombre),

                triggerEvent: true,

                axisLine: {
                    show: false
                },

                axisTick: {
                    show: false
                },

                axisLabel: {

                    width: 180,
                    overflow: 'break',
                    lineHeight: 17,
                    margin: 12,
                    color: COLORS.purpleDark,

                    formatter: (value, index) => {

                        const row = rows[index];

                        if (row[idKey] === selectedId) {

                            return `{selected|${value}}`;

                        }

                        return `{normal|${value}}`;

                    },

                    rich: {

                        selected: {

                            width: 175,
                            fontWeight: 'bold',
                            color: COLORS.purpleDark,
                            backgroundColor: COLORS.purpleLight,
                            padding: [7, 5],
                            borderRadius: 4

                        },

                        normal: {

                            width: 175,
                            color: COLORS.text,
                            fontSize: 12

                        }

                    }

                }

            },

            series: [

                {

                    name: 'Identificada',

                    type: 'bar',
                    stack: 'total',
                    barMaxWidth: 34,

                    data: rows.map(r => ({

                        value: r.porcentaje,

                        itemStyle: {

                            color:
                                color === COLORS.purple
                                && r[idKey] === selectedId

                                    ? COLORS.purpleDark
                                    : color

                        }

                    })),

                    label: {

                        show: true,
                        position: 'inside',

                        color: color === COLORS.yellow
                            ? '#463613'
                            : '#ffffff',

                        fontWeight: 'bold',

                        formatter: p =>
                            p.value >= 10
                                ? formatPct(p.value)
                                : ''

                    }

                },

                {

                    name: 'No identificada',

                    type: 'bar',
                    stack: 'total',
                    barMaxWidth: 34,

                    data: rows.map(
                        r => 100 - r.porcentaje
                    ),

                    itemStyle: {

                        color: COLORS.gray

                    },

                    label: {

                        show: true,
                        position: 'inside',
                        color: '#524d59',

                        formatter: p =>
                            p.value >= 10
                                ? formatPct(p.value)
                                : ''

                    }

                }

            ]

        };

    }

    function drawDimensions() {

        const el = document.getElementById(
            'rv2-dim-chart'
        );

        if (!el) return;

        const rows = getDimensions();

        el.style.height = Math.max(
            340,
            rows.length * 75 + 100
        ) + 'px';

        if (!dimensionChart) {

            dimensionChart = echarts.init(el);

        }

        dimensionChart.setOption(

            chartOptions(
                rows,
                COLORS.purple,
                selectedDimension,
                'id_dimension'
            ),

            true

        );

        dimensionChart.off('click');

        dimensionChart.on('click', params => {

            const row = params.componentType === 'yAxis'

                ? rows.find(r =>
                    r.nombre === params.value
                )

                : rows[params.dataIndex];

            if (!row) return;

            selectedDimension = row.id_dimension;

            selectedSubdimension = null;

            drawDimensions();

            drawSubdimensions();

            renderTestimonies();

        });

        dimensionChart.resize();

    }

    function drawSubdimensions() {

        const el = document.getElementById(
            'rv2-subdim-chart'
        );

        const title = document.getElementById(
            'rv2-subdimension-title'
        );

        if (!el || !title) return;

        title.textContent = getDimensionName(
            selectedDimension
        );

        const rows = getSubdimensions();

        const hasResponses = rows.some(
            r => r.total_dimension > 0
        );

        if (!hasResponses) {

            if (subdimensionChart) {

                subdimensionChart.dispose();

                subdimensionChart = null;

            }

            el.style.height = 'auto';

            el.innerHTML = `
                <p class="rv2-empty">
                    No se identificaron recomendaciones
                    asociadas a esta dimensión.
                </p>
            `;

            return;

        }

        if (!subdimensionChart) {

            el.innerHTML = '';

        }

        el.style.height = Math.max(
            270,
            rows.length * 75 + 100
        ) + 'px';

        if (!subdimensionChart) {

            subdimensionChart = echarts.init(el);

        }

        subdimensionChart.setOption(

            chartOptions(
                rows,
                COLORS.yellow,
                selectedSubdimension,
                'id_subdimension'
            ),

            true

        );

        subdimensionChart.off('click');

        subdimensionChart.on('click', params => {

            const row = params.componentType === 'yAxis'

                ? rows.find(r =>
                    r.nombre === params.value
                )

                : rows[params.dataIndex];

            if (!row) return;

            selectedSubdimension =
                selectedSubdimension === row.id_subdimension

                    ? null
                    : row.id_subdimension;

            drawSubdimensions();

            renderTestimonies();

        });

        subdimensionChart.resize();

    }

    function renderTestimonies() {

        const list = document.getElementById(
            'rv2-testimony-list'
        );

        const filter = document.getElementById(
            'rv2-testimony-filter'
        );

        if (!list || !filter) return;

        const ids = new Set(

            data.clasificaciones

                .filter(c =>

                    c.id_dimension === selectedDimension

                    && (

                        !selectedSubdimension

                        || c.id_subdimension
                            === selectedSubdimension

                    )

                )

                .map(c => String(c.id_transcripcion))

        );

        const testimonies = data.transcripciones
            .filter(t =>
                ids.has(String(t.id_transcripcion))
            );

        filter.innerHTML = `

            <p>

                <strong>
                    ${esc(getDimensionName(selectedDimension))}
                </strong>

                ${selectedSubdimension

                    ? ` · ${esc(getSubdimensionName(
                        selectedSubdimension
                    ))}`

                    : ''

                }

            </p>

            <span>
                ${testimonies.length}
                recomendaciones asociadas
            </span>

        `;

        if (!testimonies.length) {

            list.innerHTML = `
                <p class="rv2-empty">
                    No se encontraron recomendaciones
                    asociadas a esta selección.
                </p>
            `;

            return;

        }

        list.innerHTML = testimonies.map(t => `

            <article class="rv2-testimony">

                <span class="rv2-testimony-id">

                    Docente · ${esc(t.id_transcripcion)}

                </span>

                <p>

                    “${esc(t.transcripcion)}”

                </p>

            </article>

        `).join('');

    }

    function resizeAndDraw() {

        if (!window.echarts) return;
        const panel = document.getElementById(
            'instrumento-recomendaciones');
    
        if (!panel || panel.hidden) return;
        const dimEl = document.getElementById(
            'rv2-dim-chart'
        );
    
        const subEl = document.getElementById(
            'rv2-subdim-chart'
        );
    
        if (!dimEl || !subEl) return;
        if (dimEl.clientWidth === 0) return;
        if (dimensionChart) {
            dimensionChart.dispose();
            dimensionChart = null;
        }
    
        if (subdimensionChart) {
            subdimensionChart.dispose();
            subdimensionChart = null;
        }
    
        drawDimensions();
    
        drawSubdimensions();
    
        renderTestimonies();
    
    }

    render();

    const btnRecomendaciones = document.getElementById(
        'btn-recomendaciones'
    );
    
    if (btnRecomendaciones) {
    
        btnRecomendaciones.addEventListener('click', () => {
    
            requestAnimationFrame(() => {
    
                requestAnimationFrame(() => {
    
                    resizeAndDraw();
    
                });
    
            });
    
            setTimeout(() => {
    
                if (!dimensionChart || !subdimensionChart) {
                    resizeAndDraw();
                }
    
            }, 250);
    
        });
    
    }
    
    window.addEventListener('resize', () => {
    
        const panel = document.getElementById(
            'instrumento-recomendaciones'
        );
    
        if (!panel || panel.hidden) return;
    
        if (dimensionChart) {
    
            dimensionChart.resize();
    
            subdimensionChart?.resize();
    
        } else {
    
            resizeAndDraw();
    
        }
    
    });
    
    });
