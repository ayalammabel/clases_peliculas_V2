(function () {

    'use strict';

    let data;
    let root;
    let vistaActiva = 'dimensiones';


    /* ESCAPAR TEXTO */

    function esc(valor) {

        return String(valor ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

    }


    /* CARGAR ARCHIVO JSON */

    async function cargarDatos() {

        root.innerHTML = `
            <p class="iv2-mensaje">
                Cargando información...
            </p>
        `;

        try {

            const respuesta = await fetch(
                'data/marco-analisis-v2.json'
            );

            if (!respuesta.ok) {
                throw new Error(
                    'Error HTTP ' + respuesta.status
                );
            }

            data = await respuesta.json();

            if (
                !Array.isArray(data.dimensiones) ||
                !Array.isArray(data.subdimensiones)
            ) {
                throw new Error(
                    'La estructura del JSON no es válida.'
                );
            }

            render();

        } catch (error) {

            console.error(error);

            root.innerHTML = `
                <p class="iv2-mensaje">
                    No fue posible cargar la información.
                    Intenta actualizar la página.
                </p>
            `;

        }

    }


    /* VISTA DE DIMENSIONES */

    function renderDimensiones() {

        return `

            <div class="iv2-dimensiones">

                ${data.dimensiones.map(dimension => `

                    <article class="iv2-dimension-card">

                        <h2>
                            ${esc(dimension.nombre)}
                        </h2>

                        <p>
                            ${esc(dimension.descripcion)}
                        </p>

                    </article>

                `).join('')}

            </div>

        `;

    }


    /* VISTA DE SUBDIMENSIONES */

    function renderSubdimensiones() {

        return `

            <div class="iv2-subdimensiones">

                ${data.dimensiones.map(dimension => {

                    const subdimensiones =
                        data.subdimensiones.filter(
                            sub => sub.dimension === dimension.id
                        );

                    return `

                        <section class="iv2-grupo">

                            <h2 class="iv2-grupo-titulo">
                                ${esc(dimension.nombre)}
                            </h2>

                            <div class="iv2-grupo-contenido">

                                ${subdimensiones.map(sub => `

                                    <article class="iv2-subdimension">

                                        <h3>
                                            ${esc(sub.nombre)}
                                        </h3>

                                        <p>
                                            ${esc(sub.descripcion)}
                                        </p>

                                    </article>

                                `).join('')}

                            </div>

                        </section>

                    `;

                }).join('')}

            </div>

        `;

    }


    /* ACTUALIZAR BOTONES */

    function actualizarBotones() {

        document.querySelectorAll(
            '[data-informacion-vista]'
        ).forEach(boton => {

            const activo =
                boton.dataset.informacionVista === vistaActiva;

            boton.classList.toggle(
                'is-active',
                activo
            );

            boton.setAttribute(
                'aria-pressed',
                String(activo)
            );

        });

    }


    /* MOSTRAR VISTA SELECCIONADA */

    function render() {

        actualizarBotones();

        if (!data) return;

        if (vistaActiva === 'dimensiones') {

            root.innerHTML = renderDimensiones();

        } else {

            root.innerHTML = renderSubdimensiones();

        }

    }


    /* CAMBIAR VISTA */

    function seleccionarVista(vista) {

        if (
            vista !== 'dimensiones' &&
            vista !== 'subdimensiones'
        ) {
            return;
        }

        vistaActiva = vista;

        render();

    }


    /* INICIALIZACIÓN */

    function iniciar() {

        root = document.getElementById(
            'informacion-v2'
        );

        if (!root) return;

        document.querySelectorAll(
            '[data-informacion-vista]'
        ).forEach(boton => {

            boton.addEventListener('click', () => {

                seleccionarVista(
                    boton.dataset.informacionVista
                );

            });

        });

        actualizarBotones();

        cargarDatos();

    }


    /* EJECUTAR AL CARGAR LA PÁGINA */

    if (document.readyState === 'loading') {

        document.addEventListener(
            'DOMContentLoaded',
            iniciar
        );

    } else {

        iniciar();

    }

})();
