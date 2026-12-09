const MOMENTOS_RECORRIDO = [
    {
        key: "Antes",
        number: "01",
        intro: "La experiencia comienza antes de llegar a la sala."
    },
    {
        key: "Durante",
        number: "02",
        intro: "El encuentro con el cine activa experiencias, emociones, conversaciones y nuevas formas de participación."
    },
    {
        key: "Después",
        number: "03",
        intro: "La experiencia continúa cuando lo vivido vuelve al aula y se convierte en conversación, reflexión y creación."
    },
    {
        key: "Permanece",
        number: "04",
        intro: "Algunos aprendizajes, intereses y vínculos con el cine permanecen más allá de la experiencia inmediata."
    }
];




let recorridoMomentIndex = 0;
let recorridoThemeIndex = 0;

function escapeHTML(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

async function loadJSON(path) {

    const response = await fetch(path);

    if (!response.ok) {
        throw new Error(
            `No fue posible cargar ${path}`
        );
    }

    return response.json();

}

function initializeRecorrido() {
    recorridoMomentIndex = 0;
    recorridoThemeIndex = 0;
    renderRecorridoNavigation();
    initializeCartografiaV2();
}

function renderRecorridoNavigation() {

    const container =
        document.getElementById(
            "recorrido-navigation"
        );


    if (!container) {
        return;
    }


    container.innerHTML = "";


    MOMENTOS_RECORRIDO.forEach(
        (momento, index) => {

            const button =
                document.createElement("button");

            button.type = "button";


            /* ---------------------------------------------
               ESTADO DEL MOMENTO
            --------------------------------------------- */

            if (index < recorridoMomentIndex) {

                button.className = "completed";

            }

            else if (index === recorridoMomentIndex) {

                button.className = "active";

            }

            else {

                button.className = "upcoming";

            }


            button.innerHTML = `
                <span>
                    ${escapeHTML(momento.number)}
                </span>

                <span>
                    ${escapeHTML(momento.key)}
                </span>
            `;


            button.setAttribute(
                "aria-label",
                `Ir al momento ${momento.key}`
            );


            if (index === recorridoMomentIndex) {

                button.setAttribute(
                    "aria-current",
                    "step"
                );

            }


            button.addEventListener(
                "click",
                () => {

                    recorridoMomentIndex =
                        index;

                    recorridoThemeIndex =
                        0;

                    renderRecorridoNavigation();

                    renderRecorrido();

                    scrollStoryIntoView();

                }
            );


            container.appendChild(
                button
            );

        }
    );

}

function renderRecorrido() {
    renderCartografiaV2();
}

function scrollStoryIntoView() {

    const chapter =
        document.getElementById(
            "story-chapter"
        );


    if (!chapter) {
        return;
    }


    const reducedMotion =
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;


    chapter.scrollIntoView({
        behavior:
            reducedMotion
                ? "auto"
                : "smooth",

        block: "start"
    });

}

document.addEventListener("DOMContentLoaded", initializeRecorrido);
