(function () {
    'use strict';

    const instrumentos = {
        recuerdos: {
            archivo: 'data/estudiantes-recuerdos-v2.json',
            titulo: 'Recuerdos de la experiencia',
            descripcion:
                'Exploración de los aprendizajes, emociones y experiencias que permanecen en la memoria de los estudiantes.'
        },
        reflexiones: {
            archivo: 'data/estudiantes-reflexiones-v2.json',
            titulo: 'Nuevas miradas y reflexiones',
            descripcion:
                'Exploración de las reflexiones y nuevas comprensiones que los estudiantes identifican a partir de su experiencia en Clases de Película.'
        }
    };

    const cache = {};

    const colores = {
        morado: '#76549A',
        moradoActivo: '#503477',
        amarillo: '#EBC74E',
        gris: '#E1DFE5',
        texto: '#302C35',
        seleccion: '#EEE8F5'
    };

    let root;
    let data;
    let instrumento = 'recuerdos';
    let dimensionActiva = null;
    let subdimensionActiva = null;
    let pagina = 0;
    let solicitud = 0;

    const testimoniosPorPagina = 3;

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

    function nombreDimension(id) {
        return data.dimensiones.find(d => d.id === id)?.nombre || id;
    }

    function nombreSubdimension(id) {
        return data.subdimensiones.find(s => s.id === id)?.nombre || id;
    }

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

    async function cargarInstrumento(tipo) {

        if (!instrumentos[tipo]) return;

        const solicitudActual = ++solicitud;

        instrumento = tipo;

        actualizarEncabezado();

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
            pagina = 0;

            render();

        } catch (error) {

            if (solicitudActual !== solicitud) return;

            console.error(error);

            root.innerHTML = `
                <div class="rv2-empty">
                    No fue posible cargar los resultados.
                    Verifica la ubicación y estructura del archivo JSON.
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

    function graficoBarras(elementos, tipo) {

        if (!elementos.length) {

            return `
                <div class="rv2-empty">
                    No se identificaron respuestas asociadas
                    a esta categoría.
                </div>
            `;
        }

        const ancho = 660;
        const inicioX = 260;
        const anchoBarra = 360;
        const altoFila = 78;
        const inicioY = 55;
        const alto = inicioY + elementos.length * altoFila + 42;

        const colorBase = tipo === 'dimension'
            ? colores.morado
            : colores.amarillo;

        const eje = [0, 25, 50, 75, 100];

        return `
            <svg
                viewBox="0 0 ${ancho} ${alto}"
                width="100%"
                role="group"
                aria-label="Resultados de ${tipo === 'dimension'
                    ? 'dimensiones'
                    : 'subdimensiones'}"
                xmlns="http://www.w3.org/2000/svg"
            >

                <circle
                    cx="270" cy="15" r="6"
                    fill="${colorBase}"
                />

                <text x="282" y="19"
                    font-size="12"
                    fill="${colores.texto}">
                    Identificada
                </text>

                <circle
                    cx="400" cy="15" r="6"
                    fill="${colores.gris}"
                />

                <text x="412" y="19"
                    font-size="12"
                    fill="${colores.texto}">
                    No identificada
                </text>

                ${eje.map(v => {

                    const x = inicioX +
                        anchoBarra * v / 100;

                    return `
                        <line
                            x1="${x}"
                            y1="${inicioY - 12}"
                            x2="${x}"
                            y2="${alto - 35}"
                            stroke="#E0DDE4"
                            stroke-dasharray="4 4"
                        />

                        <text
                            x="${x}"
                            y="${alto - 12}"
                            text-anchor="middle"
                            font-size="11"
                            fill="#77717C"
                        >
                            ${v}%
                        </text>
                    `;

                }).join('')}

                ${elementos.map((item, indice) => {

                    const p = Math.max(
                        0,
                        Math.min(100, Number(item.porcentaje))
                    );

                    const restante = 100 - p;

                    const y = inicioY + indice * altoFila;
                    const centroY = y + 25;

                    const anchoIdentificado =
                        anchoBarra * p / 100;

                    const anchoRestante =
                        anchoBarra - anchoIdentificado;

                    const activo = tipo === 'dimension'
                        ? dimensionActiva === item.id
                        : subdimensionActiva === item.id;

                    const color = tipo === 'dimension'
                        ? activo
                            ? colores.moradoActivo
                            : colores.morado
                        : activo
                            ? '#D6A92D'
                            : colores.amarillo;

                    const lineas =
                        dividirTexto(item.nombre);

                    const textoY =
                        centroY -
                        (lineas.length - 1) * 7;

                    const etiqueta =
                        item.nombre + ': ' + porcentaje(p);

                    return `

                        <g
                            class="rv2-fila-grafico"
                            data-tipo="${tipo}"
                            data-id="${esc(item.id)}"
                            role="button"
                            tabindex="0"
                            aria-pressed="${activo}"
                            aria-label="${esc(etiqueta)}"
                            style="cursor:pointer"
                        >

                            <title>
                                ${esc(item.nombre)}:
                                ${item.frecuencia} respuestas
                                (${porcentaje(p)})
                            </title>

                            <rect
                                x="0"
                                y="${y - 10}"
                                width="640"
                                height="70"
                                fill="transparent"
                            />

                            ${activo ? `
                                <rect
                                    x="2"
                                    y="${y - 8}"
                                    width="250"
                                    height="66"
                                    rx="4"
                                    fill="${colores.seleccion}"
                                />
                            ` : ''}

                            <text
                                x="245"
                                y="${textoY}"
                                text-anchor="end"
                                font-size="12"
                                fill="${colores.moradoActivo}"
                                font-weight="${activo ? 700 : 400}"
                            >

                                ${lineas.map((linea, j) => `
                                    <tspan
                                        x="245"
                                        dy="${j === 0 ? 0 : 14}"
                                    >
                                        ${esc(linea)}
                                    </tspan>
                                `).join('')}

                            </text>

                            <rect
                                x="${inicioX}"
                                y="${y + 8}"
                                width="${anchoIdentificado}"
                                height="32"
                                fill="${color}"
                            />

                            <rect
                                x="${inicioX + anchoIdentificado}"
                                y="${y + 8}"
                                width="${anchoRestante}"
                                height="32"
                                fill="${colores.gris}"
                            />

                            <text
                                x="${anchoIdentificado >= 49
                                    ? inicioX + anchoIdentificado / 2
                                    : inicioX + anchoIdentificado + 5}"
                                y="${centroY + 3}"
                                text-anchor="${anchoIdentificado >= 49
                                    ? 'middle'
                                    : 'start'}"
                                font-size="11"
                                font-weight="700"
                                fill="${tipo === 'dimension' &&
                                    anchoIdentificado >= 49
                                        ? '#FFFFFF'
                                        : colores.texto}"
                            >
                                ${porcentaje(p)}
                            </text>

                            ${anchoRestante >= 49 ? `
                                <text
                                    x="${inicioX +
                                        anchoIdentificado +
                                        anchoRestante / 2}"
                                    y="${centroY + 3}"
                                    text-anchor="middle"
                                    font-size="11"
                                    fill="${colores.texto}"
                                >
                                    ${porcentaje(restante)}
                                </text>
                            ` : restante > 0 ? `
                                <text
                                    x="${inicioX + anchoBarra}"
                                    y="${y + 54}"
                                    text-anchor="end"
                                    font-size="11"
                                    fill="${colores.texto}"
                                >
                                    ${porcentaje(restante)}
                                </text>
                            ` : ''}

                        </g>

                    `;

                }).join('')}

            </svg>
        `;
    }

    function caracterizacion() {

        if (
            instrumento !== 'reflexiones' ||
            !data.tipos_respuesta?.length
        ) {
            return '';
        }

        const base = data.indicadores.estudiantes;

        const categorias = [
            '#503477',
            '#947AB1',
            '#A19BAA',
            '#EBC74E',
            '#C5C1CA'
        ];

        return `
            <section class="ev2-caracterizacion">

                <h3>Caracterización de las respuestas</h3>

                <p class="rv2-nota">
                    Distribución de las ${esc(base)} respuestas
                    según el tipo de información proporcionada.
                </p>

                <div class="ev2-tipos">

                    ${data.tipos_respuesta.map((item, i) => {

                        const p = Math.max(
                            0,
                            Math.min(100, Number(item.porcentaje))
                        );

                        return `
                            <div class="ev2-tipo">

                                <div class="ev2-tipo-label">

                                    <span>
                                        ${esc(item.nombre)}
                                    </span>

                                    <strong>
                                        ${esc(item.frecuencia)}
                                        (${porcentaje(p)})
                                    </strong>

                                </div>

                                <div class="ev2-barra-fondo">

                                    <div
                                        class="ev2-barra-valor"
                                        style="
                                            width:${p}%;
                                            background:${categorias[i] ||
                                                colores.morado};
                                        "
                                    ></div>

                                </div>
                            </div>
                        `;

                    }).join('')}

                </div>

                <p class="rv2-nota">
                    El análisis de dimensiones y subdimensiones
                    se realiza exclusivamente sobre las respuestas
                    con contenido temático identificado.
                    Las demás respuestas no se interpretan
                    automáticamente como ausencia de aportes
                    del programa.
                </p>

            </section>
        `;
    }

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

                        <div id="ev2-grafico-dimensiones">
                            ${graficoBarras(
                                dimensionesVisibles(),
                                'dimension'
                            )}
                        </div>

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

                        <div id="ev2-grafico-subdimensiones">
                            ${graficoBarras(
                                subdimensionesVisibles(),
                                'subdimension'
                            )}
                        </div>

                        <p class="rv2-nota">
                            El porcentaje se calcula dividiendo
                            las respuestas asociadas a cada
                            subdimensión entre el total de
                            respuestas de la dimensión
                            seleccionada.
                        </p>

                    </article>

                </div>

            </section>
        `;
    }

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

    function testimonios() {

        const lista = obtenerTestimonios();

        const total = lista.length;

        const maxPagina = Math.max(
            0,
            Math.ceil(total / testimoniosPorPagina) - 1
        );

        pagina = Math.min(
            Math.max(0, pagina),
            maxPagina
        );

        const inicio =
            pagina * testimoniosPorPagina;

        const fin = Math.min(
            inicio + testimoniosPorPagina,
            total
        );

        const visibles =
            lista.slice(inicio, fin);

        const nombre = subdimensionActiva
            ? nombreSubdimension(subdimensionActiva)
            : dimensionActiva
                ? nombreDimension(dimensionActiva)
                : '';

        return `
            <section class="rv2-testimonios">

                <h3>Testimonios de estudiantes</h3>

                <p>${esc(nombre)}</p>

                ${subdimensionActiva ? `

                    <button
                        type="button"
                        class="ev2-ver-dimension"
                        data-accion="limpiar-subdimension"
                    >
                        Ver todos los testimonios de la dimensión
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
                            data-accion="anterior"
                            aria-label="Testimonios anteriores"
                            ${pagina === 0 ? 'disabled' : ''}
                        >
                            ←
                        </button>

                        <span>
                            ${inicio + 1}–${fin} de ${total}
                        </span>

                        <button
                            type="button"
                            data-accion="siguiente"
                            aria-label="Testimonios siguientes"
                            ${pagina >= maxPagina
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

    function render() {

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

                ${caracterizacion()}

                ${resultados()}

                <div id="ev2-testimonios">
                    ${testimonios()}
                </div>

                <p class="rv2-nota ev2-nota-final">
                    Base general:
                    ${esc(data.indicadores.estudiantes)}
                    respuestas.
                    Base del análisis temático:
                    ${esc(data.indicadores.aportes)}
                    respuestas.
                    Una respuesta puede estar asociada
                    a varias dimensiones y subdimensiones,
                    por lo que los porcentajes no necesariamente
                    suman 100%.
                </p>

            </div>
        `;
    }

    function actualizarTestimonios() {

        const contenedor =
            document.getElementById('ev2-testimonios');

        if (contenedor) {
            contenedor.innerHTML = testimonios();
        }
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

    function seleccionarCategoria(elemento) {

        const tipo = elemento.dataset.tipo;
        const id = elemento.dataset.id;

        if (tipo === 'dimension') {

            dimensionActiva = id;
            subdimensionActiva = null;
            pagina = 0;

            render();

            restaurarFoco(tipo, id);
        }

        if (tipo === 'subdimension') {

            subdimensionActiva =
                subdimensionActiva === id ? null : id;

            pagina = 0;

            render();

            restaurarFoco(tipo, id);
        }
    }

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

                seleccionarCategoria(categoria);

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
        });

        root.addEventListener('keydown', evento => {

            const elemento = evento.target.closest(
                '[data-tipo][data-id]'
            );

            if (
                elemento &&
                (evento.key === 'Enter' ||
                 evento.key === ' ')
            ) {

                evento.preventDefault();

                seleccionarCategoria(elemento);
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
