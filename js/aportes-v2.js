document.addEventListener('DOMContentLoaded', async () => {

    const root = document.getElementById('aportes-v2');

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

    /* =====================================================
       FUNCIONES GENERALES
    ===================================================== */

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

    /* =====================================================
       CARGA DE DATOS
    ===================================================== */

    try {

        const response = await fetch(
            'data/docentes-aportes-v2.json'
        );

        if (!response.ok) {
            throw new Error(response.status);
        }

        data = await response.json();

    } catch (error) {

        console.error(
            'Error cargando aportes:',
            error
        );

        root.innerHTML = `
            <p class="rv2-empty">
                No fue posible cargar los aportes
                a la formación.
            </p>
        `;

        return;

    }

    /* =====================================================
       DIMENSIONES Y SUBDIMENSIONES
    ===================================================== */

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

            .filter(d => Number(d.frecuencia) > 0)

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

                && Number(s.frecuencia) > 0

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

    selectedDimension =
        getDimensions()[0]?.id_dimension || null;

    /* =====================================================
       INDICADORES
    ===================================================== */

    function indicators() {

        return `

            <div class="rv2-indicators">

                <div class="rv2-indicator">
                    <strong>${data.indicadores.docentes}</strong>
                    <span>Docentes con aportes</span>
                </div>

                <div class="rv2-indicator">
                    <strong>${data.indicadores.aportes}</strong>
                    <span>Respuestas analizadas</span>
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

    /* =====================================================
       ESTRUCTURA DEL INSTRUMENTO
    ===================================================== */

    function render() {

        root.innerHTML = `

            ${indicators()}

            <div class="rv2-question">

                <p class="rv2-label">
                    APORTES A LA FORMACIÓN
                </p>

                <p>
                    ${esc(data.pregunta)}
                </p>

            </div>

            <h2 class="rv2-results-title">
                Resultados de los aportes a la formación
            </h2>

            <p class="rv2-instruction">
                Selecciona una dimensión o subdimensión
                para explorar los testimonios asociados.
            </p>

            <div class="rv2-grid">

                <div class="rv2-card">

                    <h3>Dimensiones</h3>

                    <div
                        id="av2-dim-chart"
                        class="rv2-chart"
                    ></div>

                    <p class="rv2-note">
                        El porcentaje se calcula dividiendo
                        las respuestas asociadas a cada
                        dimensión entre el total de
                        respuestas analizadas.
                    </p>

                </div>

                <div class="rv2-card">

                    <h3>Subdimensiones</h3>

                    <h4 id="av2-subdimension-title"></h4>

                    <div
                        id="av2-subdim-chart"
                        class="rv2-chart"
                    ></div>

                    <p class="rv2-note">
                        El porcentaje se calcula dividiendo
                        las respuestas asociadas a cada
                        subdimensión entre el total de
                        respuestas de la dimensión
                        seleccionada.
                    </p>

                </div>

            </div>

            <div class="rv2-card rv2-testimonies">

                <h3>Testimonios de docentes</h3>

                <div
                    id="av2-testimony-filter"
                    class="rv2-filter"
                ></div>

                <div
                    id="av2-testimony-list"
                    class="av2-testimony-list"
                ></div>

            </div>

        `;

        drawDimensions();
        drawSubdimensions();
        renderTestimonies();

    }

    /* =====================================================
       GRÁFICOS SVG
    ===================================================== */

    function drawChart(
        el,
        rows,
        color,
        selectedId,
        idKey,
        onSelect
    ) {

        const width = 620;
        const left = 235;
        const right = 30;
        const top = 60;
        const rowHeight = 78;

        const plotWidth = width - left - right;
        const plotHeight = rows.length * rowHeight;
        const height = top + plotHeight + 45;

        const ticks = [0, 25, 50, 75, 100];

        function wrapText(value, maxLength = 29) {

            const words = value.split(' ');
            const lines = [];

            let line = '';

            words.forEach(word => {

                if (
                    (line + ' ' + word).trim().length
                    > maxLength
                ) {

                    if (line) lines.push(line);

                    line = word;

                } else {

                    line = (line + ' ' + word).trim();

                }

            });

            if (line) lines.push(line);

            return lines;

        }

        const grid = ticks.map(tick => {

            const x = left + plotWidth * tick / 100;

            return `

                <line
                    x1="${x}"
                    y1="${top}"
                    x2="${x}"
                    y2="${top + plotHeight}"
                    stroke="#dedbe3"
                    stroke-dasharray="5 4"
                />

                <text
                    x="${x}"
                    y="${top + plotHeight + 25}"
                    text-anchor="middle"
                    fill="#777080"
                    font-size="12"
                >
                    ${tick}%
                </text>

            `;

        }).join('');

        const bars = rows.map((row, i) => {

            const percentage = Math.max(
                0,
                Math.min(
                    100,
                    Number(row.porcentaje)
                )
            );

            const remaining = 100 - percentage;

            const y = top + i * rowHeight;

            const barY = y + 22;
            const barHeight = 30;

            const identifiedWidth =
                plotWidth * percentage / 100;

            const remainingWidth =
                plotWidth * remaining / 100;

            const active =
                row[idKey] === selectedId;

            const barColor =

                active && color === COLORS.purple

                    ? COLORS.purpleDark

                    : color;

            const lines = wrapText(row.nombre);

            const labelY =
                y + rowHeight / 2
                - (lines.length - 1) * 7;

            const label = lines.map((line, j) => `

                <tspan
                    x="${left - 12}"
                    dy="${j === 0 ? 0 : 15}"
                >
                    ${esc(line)}
                </tspan>

            `).join('');

            const total =
                row.total_transcripciones
                ?? row.total_dimension
                ?? 0;

            return `

                <g
                    data-chart-id="${esc(row[idKey])}"
                    role="button"
                    tabindex="0"
                    aria-pressed="${active}"
                    aria-label="${esc(row.nombre)}: ${formatPct(percentage)}"
                    style="cursor:pointer;"
                >

                    <title>
                        ${esc(row.nombre)}:
                        ${row.frecuencia} de ${total}
                        (${formatPct(percentage)})
                    </title>

                    <rect
                        x="0"
                        y="${y + 3}"
                        width="${width}"
                        height="${rowHeight - 6}"
                        fill="transparent"
                    />

                    ${active ? `

                        <rect
                            x="2"
                            y="${y + 5}"
                            width="${left - 8}"
                            height="${rowHeight - 10}"
                            rx="5"
                            fill="${COLORS.purpleLight}"
                        />

                    ` : ''}

                    <text
                        x="${left - 12}"
                        y="${labelY}"
                        text-anchor="end"
                        fill="${COLORS.purpleDark}"
                        font-size="12"
                        font-weight="${active ? 700 : 400}"
                    >
                        ${label}
                    </text>

                    <rect
                        x="${left}"
                        y="${barY}"
                        width="${identifiedWidth}"
                        height="${barHeight}"
                        fill="${barColor}"
                    />

                    <rect
                        x="${left + identifiedWidth}"
                        y="${barY}"
                        width="${remainingWidth}"
                        height="${barHeight}"
                        fill="${COLORS.gray}"
                    />

                    ${percentage >= 10 ? `

                        <text
                            x="${left + identifiedWidth / 2}"
                            y="${barY + 19}"
                            text-anchor="middle"
                            font-size="12"
                            font-weight="700"
                            fill="${color === COLORS.yellow
                                ? '#463613'
                                : '#ffffff'}"
                        >
                            ${formatPct(percentage)}
                        </text>

                    ` : ''}

                    ${remaining >= 10 ? `

                        <text
                            x="${left + identifiedWidth + remainingWidth / 2}"
                            y="${barY + 19}"
                            text-anchor="middle"
                            font-size="12"
                            fill="#524d59"
                        >
                            ${formatPct(remaining)}
                        </text>

                    ` : ''}

                </g>

            `;

        }).join('');

        el.style.height = 'auto';

        el.innerHTML = `

            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 ${width} ${height}"
                width="100%"
                style="display:block;height:auto;overflow:visible;font-family:Arial,sans-serif;"
                aria-label="Gráfico de porcentajes"
            >

                <circle
                    cx="220"
                    cy="25"
                    r="6"
                    fill="${color}"
                />

                <text
                    x="232"
                    y="29"
                    font-size="13"
                    fill="#625c6b"
                >
                    Identificada
                </text>

                <circle
                    cx="350"
                    cy="25"
                    r="6"
                    fill="${COLORS.gray}"
                />

                <text
                    x="362"
                    y="29"
                    font-size="13"
                    fill="#625c6b"
                >
                    No identificada
                </text>

                ${grid}

                ${bars}

            </svg>

        `;

        el.querySelectorAll('[data-chart-id]')

            .forEach(item => {

                function select() {

                    onSelect(item.dataset.chartId);

                }

                item.addEventListener(
                    'click',
                    select
                );

                item.addEventListener(
                    'keydown',
                    event => {

                        if (

                            event.key === 'Enter'

                            || event.key === ' '

                        ) {

                            event.preventDefault();

                            select();

                        }

                    }
                );

            });

    }

    /* =====================================================
       GRÁFICO DE DIMENSIONES
    ===================================================== */

    function drawDimensions() {

        const el = document.getElementById(
            'av2-dim-chart'
        );

        if (!el) return;

        const rows = getDimensions();

        if (!rows.length) {

            el.style.height = 'auto';

            el.innerHTML = `
                <p class="rv2-empty">
                    No se identificaron dimensiones.
                </p>
            `;

            return;

        }

        drawChart(

            el,

            rows,

            COLORS.purple,

            selectedDimension,

            'id_dimension',

            id => {

                selectedDimension = id;

                selectedSubdimension = null;

                drawDimensions();

                drawSubdimensions();

                renderTestimonies();

            }

        );

    }

    /* =====================================================
       GRÁFICO DE SUBDIMENSIONES
    ===================================================== */

    function drawSubdimensions() {

        const el = document.getElementById(
            'av2-subdim-chart'
        );

        const title = document.getElementById(
            'av2-subdimension-title'
        );

        if (!el || !title) return;

        title.textContent = selectedDimension

            ? getDimensionName(selectedDimension)

            : '';

        const rows = getSubdimensions();

        if (!rows.length) {

            el.style.height = 'auto';

            el.innerHTML = `

                <p class="rv2-empty">
                    No se identificaron aportes
                    asociados a esta dimensión.
                </p>

            `;

            return;

        }

        drawChart(

            el,

            rows,

            COLORS.yellow,

            selectedSubdimension,

            'id_subdimension',

            id => {

                selectedSubdimension =

                    selectedSubdimension === id

                        ? null

                        : id;

                drawSubdimensions();

                renderTestimonies();

            }

        );

    }

    /* =====================================================
       TESTIMONIOS ASOCIADOS
    ===================================================== */

    function renderTestimonies() {

        const list = document.getElementById(
            'av2-testimony-list'
        );

        const filter = document.getElementById(
            'av2-testimony-filter'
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

                .map(c =>
                    String(c.id_transcripcion)
                )

        );

        const testimonies = data.transcripciones

            .filter(t =>

                ids.has(
                    String(t.id_transcripcion)
                )

            );

        const dimensionName = selectedDimension

            ? getDimensionName(selectedDimension)

            : 'Sin dimensión identificada';

        filter.innerHTML = `

            <p>

                <strong>
                    ${esc(dimensionName)}
                </strong>

                ${selectedSubdimension

                    ? ` · ${esc(
                        getSubdimensionName(
                            selectedSubdimension
                        )
                    )}`

                    : ''

                }

            </p>

            <span>
                ${testimonies.length}
                respuestas asociadas
            </span>

        `;

        if (!testimonies.length) {

            list.innerHTML = `

                <p class="rv2-empty">
                    No se encontraron testimonios
                    asociados a esta selección.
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

    /* =====================================================
       ESTILOS COMPLEMENTARIOS
    ===================================================== */

    const style = document.createElement('style');

    style.textContent = `

        #aportes-v2 {
            width: 100%;
            min-width: 0;
            padding-top: 24px;
            color: #302b36;
        }

        #av2-testimony-list {
            display: grid;
            grid-template-columns:
                repeat(2, minmax(0, 1fr));
            gap: 16px;
            min-width: 0;
        }

        @media (max-width: 700px) {

            #aportes-v2 {
                padding-top: 16px;
            }

            #av2-testimony-list {
                grid-template-columns:
                    minmax(0, 1fr);
            }

        }

    `;

    document.head.appendChild(style);

    /* =====================================================
       INICIALIZACIÓN
    ===================================================== */

    render();

});
