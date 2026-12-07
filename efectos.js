
document.addEventListener("DOMContentLoaded", () => {
    const reducirMovimiento = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    // ELEMENTOS QUE APARECEN AL DESPLAZARSE
    const elementos = document.querySelectorAll(
        ".introduccion, .estadisticas, .titulo-seccion, .grupo-especies, .amenazas, .conservacion, .juego-seccion, .fuentes, .card, .amenaza"
    );

    elementos.forEach((elemento, indice) => {
        elemento.classList.add("revelar");

        if (elemento.classList.contains("card")) {
            elemento.style.setProperty(
                "--retraso",
                `${(indice % 4) * 120}ms`
            );
        }
    });

    if (!reducirMovimiento && "IntersectionObserver" in window) {
        const observador = new IntersectionObserver((entradas, observer) => {
            entradas.forEach((entrada) => {
                if (entrada.isIntersecting) {
                    entrada.target.classList.add("visible");
                    observer.unobserve(entrada.target);
                }
            });
        }, { threshold: 0.12 });

        elementos.forEach((elemento) => {
            observador.observe(elemento);
        });
    } else {
        elementos.forEach((elemento) => {
            elemento.classList.add("visible");
        });
    }

    // ANIMACIÓN DE LA GRÁFICA
    const grafica = document.querySelector(".grafica-contenedor");

    if (grafica) {
        grafica.querySelectorAll(".barra-valor").forEach((barra) => {
            const valor = Number(barra.dataset.valor);

            if (Number.isFinite(valor)) {
                barra.style.setProperty(
                    "--ancho",
                    `${Math.max(0, Math.min(100, valor))}%`
                );
            }
        });

        if (!reducirMovimiento && "IntersectionObserver" in window) {
            const observadorGrafica = new IntersectionObserver((entradas, observer) => {
                entradas.forEach((entrada) => {
                    if (entrada.isIntersecting) {
                        grafica.classList.add("animada");
                        observer.unobserve(grafica);
                    }
                });
            }, { threshold: 0.2 });

            observadorGrafica.observe(grafica);
        } else {
            grafica.classList.add("animada");
        }
    }
});
