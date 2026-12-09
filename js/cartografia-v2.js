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
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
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
