
(() => {
    'use strict';

    const el = (tag, cls, text) => {
        const x = document.createElement(tag);
        if (cls) x.className = cls;
        if (text !== undefined) x.textContent = text;
        return x;
    };

    const pct = n =>
        new Intl.NumberFormat('es-CO', {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1
        }).format(n) + ' %';

    const button = (text, cls, fn) => {
        const b = el('button', cls, text);
        b.type = 'button';
        b.addEventListener('click', fn);
        return b;
    };

    const note = t => el('p', 'enc-note', t);

    const select = (group, b) => {
        group.querySelectorAll('button').forEach(x =>
            x.setAttribute('aria-pressed', String(x === b))
        );
    };

    // ==========================================
    // CARRUSEL DE PARTICIPACIONES
    // ==========================================

    function testimony(root, title, rows, key, description = '') {

        root.replaceChildren(el('h3', '', title));

        if (description) {
            root.append(note(description));
        }

        const unique = [
            ...new Map(rows.map(r => [r._index, r])).values()
        ];

        if (!unique.length) {
            root.append(note('No hay participaciones asociadas.'));
            return;
        }

        let i = 0;

        const quote = el('blockquote');
        const meta = note('');
        const count = el('span');

        const prev = button('← Anterior', '', () => {
            i--;
            paint();
        });

        const next = button('Siguiente →', '', () => {
            i++;
            paint();
        });

        const paint = () => {
            quote.textContent = unique[i][key];
            meta.textContent = 'Participación ' + unique[i]._index;
            count.textContent = `${i + 1} de ${unique.length}`;

            prev.disabled = i === 0;
            next.disabled = i === unique.length - 1;
        };

        const controls = el('div', 'enc-controls');

        controls.append(prev, count, next);
        root.append(quote, meta, controls);

        paint();
    }

    // ==========================================
    // COMPONENTES GENERALES
    // ==========================================

    function section(root, title, q) {

        const s = el('section', 'enc-section');

        const introductions = {
            'Aportes a la formación académica y ciudadana': 'Desde su práctica pedagógica, los docentes identifican diferentes contribuciones de Clases de Película a la formación de los estudiantes. Sus respuestas permiten reconocer los aportes del cine como recurso pedagógico y como espacio de reflexión, encuentro y comprensión de otras realidades.',
            'Recomendaciones para fortalecer Clases de Película': 'Las recomendaciones de los docentes permiten identificar oportunidades para fortalecer la experiencia cinematográfica, ampliar su alcance y potenciar su articulación con los procesos formativos de las instituciones educativas.',
            'Recuerdos de la experiencia': 'Los conceptos identificados en las respuestas permiten reconocer las actividades, emociones, aprendizajes y elementos de la experiencia que permanecen en la memoria de los estudiantes después de su participación en Clases de Película.',
            'Cambio de perspectiva': 'El cine ofrece la posibilidad de acercarse a experiencias y realidades distintas a las propias. Esta sección explora si la participación en Clases de Película propició cambios en la manera en que los estudiantes comprenden su entorno, a otras personas y a sí mismos.'
        };
        s.append(el('h2', '', title));
        if (introductions[title]) s.append(el('p', 'enc-introduccion', introductions[title]));
        s.append(el('p', 'enc-pregunta-original', q.pregunta));

        root.append(s);

        return s;
    }

    function bar(name, value, max, label, fn) {

        const b = button('', 'enc-bar', fn);
        const r = el('span', 'enc-label');
        const track = el('span', 'enc-track');
        const fill = el('span', 'enc-fill');

        r.append(
            el('span', '', name),
            el('strong', '', label)
        );

        fill.style.width = (value / max * 100) + '%';

        track.append(fill);
        b.append(r, track);

        return b;
    }

    async function load(file) {

        const r = await fetch('data/' + file + '.json');

        if (!r.ok) throw Error(file);

        return (await r.json()).preguntas[0];
    }

    // ==========================================
    // DOCENTES - PREGUNTAS 22 Y 23
    // DISEÑO MINIMALISTA Y PORCENTAJES
    // ==========================================

    function docentes(root, q, n) {

        const s = section(root, q.titulo, q);

        s.classList.add('enc-docentes-minimal');

        s.append(
            note(
                'Selecciona una categoría para explorar las participaciones.'
            )
        );

        const group = el('div', 'enc-bars');
        const detail = el('div', 'enc-detail');

        s.append(
            group,
            note(
                'Base: ' + q.total_respuestas +
                ' docentes. Una respuesta puede estar asociada a varias categorías.'
            ),
            detail
        );

        [...q.categorias]
            .sort((a, b) => b.frecuencia - a.frecuencia)
            .forEach(c => {

                let btn;

                const action = () => {

                    select(group, btn);

                    testimony(
                        detail,
                        c.nombre,
                        c.comentarios,
                        'preg_' + n,
                        c.interpretacion
                    );
                };

                const label = new Intl.NumberFormat('es-CO', {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1
                }).format(
                    c.frecuencia / q.total_respuestas * 100
                ) + ' %';

                btn = bar(
                    c.nombre,
                    c.frecuencia,
                    q.total_respuestas,
                    label,
                    action
                );

                group.append(btn);
            });

        group.firstElementChild?.click();
    }

    // ==========================================
    // ESTUDIANTES - PREGUNTA 27
    // NUBE DE CONCEPTOS
    // ==========================================

    function recuerdos(root, q) {
    
        const s = section(
            root,
            'Recuerdos de la experiencia',
            q
        );
    
        s.classList.add('enc-recuerdos');
    

    
        const conceptos = [...q.conceptos]
            .sort((a, b) => b.frecuencia - a.frecuencia);
    
        const colores = [
            '#351957',
            '#7654A5',
            '#A16C93',
            '#96712F',
            '#937BB4'
        ];
    
        const ns = 'http://www.w3.org/2000/svg';
    
        const svg = document.createElementNS(ns, 'svg');
    
        svg.setAttribute('class', 'enc-wordcloud');
        svg.setAttribute('role', 'group');
        svg.setAttribute(
            'aria-label',
            'Nube de conceptos recordados por los estudiantes'
        );
    
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
    
        const max = Math.max(
            ...conceptos.map(c => c.frecuencia),
            1
        );
    
        const colocados = [];
    
        const cx = 500;
        const cy = 260;
    
        conceptos.forEach((c, i) => {
    
            const size = 17 + 48 *
                Math.pow(
                    (c.frecuencia - 1) / Math.max(max - 1, 1),
                    0.7
                );
    
            const weight = c.frecuencia > 2 ? 700 : 500;
    
            ctx.font = `${weight} ${size}px Arial`;
    
            const width = ctx.measureText(c.nombre).width + 14;
            const height = size * 1.35;
    
            let x = cx;
            let y = cy;
    
            for (let step = 0; ; step++) {
    
                const angle = step * 0.22 + i * 2.4;
                const radius = step * 0.65;
    
                x = cx + Math.cos(angle) * radius * 1.65;
                y = cy + Math.sin(angle) * radius * 0.8;
    
                const collision = colocados.some(p =>
                    Math.abs(x - p.x) < (width + p.width) / 2 &&
                    Math.abs(y - p.y) < (height + p.height) / 2
                );
    
                if (!collision) break;
            }
    
            colocados.push({
                x,
                y,
                width,
                height
            });
    
            const word = document.createElementNS(ns, 'text');
    
            word.setAttribute('x', x);
            word.setAttribute('y', y);
            word.setAttribute('text-anchor', 'middle');
            word.setAttribute('dominant-baseline', 'central');
            word.setAttribute('font-family', 'Arial, sans-serif');
            word.setAttribute('font-size', size);
            word.setAttribute('font-weight', weight);
            word.setAttribute('fill', colores[i % colores.length]);
            word.setAttribute('tabindex', '0');
    
            word.textContent = c.nombre;
    
            const porcentaje = new Intl.NumberFormat('es-CO', {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1
            }).format(c.frecuencia / 48 * 100);
    
            const tooltip = document.createElementNS(ns, 'title');
    
            tooltip.textContent = `${c.nombre}: ${porcentaje} %`;
    
            word.setAttribute(
                'aria-label',
                tooltip.textContent
            );
    
            word.append(tooltip);
            svg.append(word);
        });
    
        if (colocados.length) {
    
            const minX = Math.min(
                ...colocados.map(p => p.x - p.width / 2)
            ) - 25;
    
            const maxX = Math.max(
                ...colocados.map(p => p.x + p.width / 2)
            ) + 25;
    
            const minY = Math.min(
                ...colocados.map(p => p.y - p.height / 2)
            ) - 25;
    
            const maxY = Math.max(
                ...colocados.map(p => p.y + p.height / 2)
            ) + 25;
    
            svg.setAttribute(
                'viewBox',
                `${minX} ${minY} ${maxX - minX} ${maxY - minY}`
            );
        }
    
        s.append(svg, note('El tamaño de cada concepto representa su recurrencia en las respuestas de los estudiantes.'));
    
        s.append(
            note(
                'Base: 48 estudiantes. Una respuesta puede contener ' +
                'varios conceptos. Cinco respuestas sin conceptos ' +
                'identificados no se incluyen en la nube.'
            )
        );
    }


    // ==========================================
    // ILUSTRACIONES DE LAS TRES MIRADAS
    // ==========================================

    const art = [

        `<circle cx="50" cy="26" r="13" fill="#f1c84b"/>
         <path d="M25 83Q25 45 50 45Q75 45 75 83Z"
         fill="#bca6d6"/>`,

        `<circle cx="30" cy="30" r="12" fill="#f1c84b"/>
         <circle cx="70" cy="30" r="12" fill="#bca6d6"/>
         <path d="M8 83Q8 48 30 48Q52 48 52 83Z
                  M48 83Q48 48 70 48Q92 48 92 83Z"
         fill="#bca6d6"/>`,

        `<circle cx="76" cy="20" r="11" fill="#f1c84b"/>
         <path d="M0 72L30 25 60 72 80 43 100 72V90H0Z"
         fill="#bca6d6"/>
         <path d="M20 90V63H37V90
                  M43 90V53H60V90
                  M68 90V70H85V90"
         fill="#f1c84b"/>`
    ];

    // ==========================================
    // ESTUDIANTES - PREGUNTA 28
    // CAMBIO DE PERSPECTIVA
    // ==========================================

    function reflexion(root, q) {
        const s = section(root, 'Cambio de perspectiva', q);
        s.classList.add('enc-reflexion');
        const total = q.total_respuestas;
        const cambios = q.total_con_cambio;
        const temas = q.total_con_tematica;
        const resumen = el('div', 'enc-hallazgo');
        resumen.append(el('strong', '', pct(cambios / total * 100)),
            el('p', '', 'De los estudiantes manifestó un cambio total o parcial en su perspectiva.'));
        const stack = el('div', 'enc-stack');
        stack.setAttribute('aria-hidden', 'true');
        const legend = el('div', 'enc-legend');
        const colors = ['#563080', '#A28ABA', '#CEC4D9', '#827D88'];
        q.tipos_respuesta.forEach((r, i) => {
            const seg = el('span');
            seg.style.width = (r.frecuencia / total * 100) + '%';
            seg.style.background = colors[i];
            stack.append(seg);
            const item = el('div', 'enc-legend-item');
            const dot = el('span', 'enc-legend-dot');
            dot.style.background = colors[i];
            const content = el('div');
            content.append(el('span', '', r.nombre), el('strong', '', pct(r.frecuencia / total * 100)));
            item.append(dot, content);
            legend.append(item);
        });
        s.append(resumen, stack, legend, note('Base: ' + total + ' estudiantes.'));

        const miradas = el('div', 'enc-miradas');
        miradas.append(el('h3', 'enc-miradas-titulo', 'Más allá de mi propia realidad'),
            el('p', 'enc-introduccion', 'Entre quienes manifestaron algún cambio de perspectiva, las respuestas permiten identificar tres ámbitos de reflexión: la propia vida, las experiencias de otras personas y las realidades sociales y territoriales. Estos ámbitos no representan etapas ni niveles de transformación, sino diferentes formas de interpretar la experiencia cinematográfica.'),
            note('Selecciona una mirada para explorar sus temáticas y participaciones.'));
        const film = el('div', 'enc-miradas-grid');
        const unknown = el('div', 'enc-miradas-unknown');
        const detail = el('div', 'enc-miradas-detail');
        miradas.append( film, note('Base: ' + cambios + ' estudiantes. El ' +pct((cambios - temas) / cambios * 100) +' no especificó el contenido de su reflexión.'),    detail);
        s.append(miradas);

        function show(a, b) {
            select(film, b);
            select(unknown, b);
            detail.replaceChildren(el('h3', '', a.nombre));
            const cats = el('div', 'enc-bars');
            const quotes = el('div', 'enc-detail enc-voces-estudiantes');
            if (a.categorias.length) {
            // Estudiantes únicos asociados a la mirada seleccionada
            const estudiantesMirada = new Set(
                a.categorias.flatMap(c =>
                    c.comentarios.map(r => String(r._index))
                )
            );
        
            const baseMirada = estudiantesMirada.size;
        
            a.categorias.forEach(c => {
        
                const frecuenciaCategoria = new Set(
                    c.comentarios.map(r => String(r._index))
                ).size;
        
                const cb = bar(
                    c.nombre,
                    frecuenciaCategoria,
                    baseMirada,
                    pct(frecuenciaCategoria / baseMirada * 100),
                    () => {
                        select(cats, cb);
                        testimony(quotes, c.nombre, c.comentarios, 'preg_28');
                    });
                    cats.append(cb);
                });
                const all = button('Ver todas las participaciones de esta mirada', 'enc-ver-todas', () => {
                    select(cats, null);
                    testimony(quotes, a.nombre, a.comentarios, 'preg_28');
                });
                detail.append(cats,note('Base: ' + baseMirada +' estudiantes asociados a esta mirada. ' +'Una respuesta puede estar asociada a varias temáticas.'), all, quotes);
                cats.firstElementChild.click();
            } else {
                detail.append(quotes);
                testimony(quotes, a.nombre, a.comentarios, 'preg_28');
            }
        }
        q.ambitos.forEach((a, i) => {
            const b = button('', i < 3 ? 'enc-mirada' : 'enc-mirada-no-especificada', () => show(a, b));
            if (i < 3) {
                const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                svg.setAttribute('viewBox', '0 0 100 100');
                svg.setAttribute('aria-hidden', 'true');
                svg.innerHTML = art[i];
                b.append(svg, el('strong', 'enc-mirada-valor', pct(a.frecuencia / cambios * 100)), el('span', 'enc-mirada-nombre', a.nombre));
                film.append(b);
            } else {
                b.append(el('span', '', a.nombre), el('strong', '', pct(a.frecuencia / cambios * 100)));
                unknown.append(b, note('Manifestaron un cambio, pero no precisaron su contenido.'));
            }
        });
        film.firstElementChild?.click();
    }

    // ==========================================
    // INICIALIZACIÓN Y CARGA DE LOS JSON
    // ==========================================

    async function init(id, files, render) {

        const root = document.getElementById(id);

        try {

            const qs = await Promise.all(files.map(load));

            render(root, qs);

        } catch (e) {

            root.replaceChildren(
                note(
                    'No fue posible cargar los resultados de la encuesta. ' +
                    'Verifica los archivos de datos y recarga la página.'
                )
            );

            console.error(e);
        }
    }

    // Encuestas de docentes

    init(
        'enc-docentes',
        [
            'docentes_formulario_p22',
            'docentes_formulario_p23'
        ],
        (r, q) => {
            docentes(r, q[0], 22);
            docentes(r, q[1], 23);
        }
    );

    // Encuestas de estudiantes

    init(
        'enc-estudiantes',
        [
            'estudiantes_formulario_p27',
            'estudiantes_formulario_p28'
        ],
        (r, q) => {
            recuerdos(r, q[0]);
            reflexion(r, q[1]);
        }
    );

})();


