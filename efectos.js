
/* =========================================
   FAUNA COLOMBIA - EFECTOS VISUALES
   Este archivo no modifica el minijuego.
========================================= */

document.addEventListener("DOMContentLoaded", () => {
    const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Animaciones al entrar en pantalla
    const elementos = document.querySelectorAll(
        ".introduccion, .estadisticas, .titulo-seccion, .grupo-especies, .amenazas, .conservacion, .juego-seccion, .fuentes"
    );

    if (!reducirMovimiento && "IntersectionObserver" in window) {
        document.documentElement.classList.add("animaciones-activas");

        const observador = new IntersectionObserver((entradas, observer) => {
            entradas.forEach((entrada) => {
                if (entrada.isIntersecting) {
                    entrada.target.classList.add("visible");
                    observer.unobserve(entrada.target);
                }
            });
        }, { threshold: 0.12 });

        elementos.forEach((elemento) => observador.observe(elemento));
    }

    // Las barras se animan cuando la gráfica aparece en pantalla
    const grafica = document.querySelector(".grafica-contenedor");

    if (grafica) {
        const barras = grafica.querySelectorAll(".barra-valor");

        barras.forEach((barra) => {
            const valor = Number(barra.dataset.valor);
            barra.style.setProperty("--ancho", `${valor}%`);
        });

        if (!reducirMovimiento && "IntersectionObserver" in window) {
            const observadorGrafica = new IntersectionObserver((entradas, observer) => {
                entradas.forEach((entrada) => {
                    if (entrada.isIntersecting) {
                        grafica.classList.add("animada");
                        observer.unobserve(grafica);
                    }
                });
            }, { threshold: 0.35 });

            observadorGrafica.observe(grafica);
        } else {
            grafica.classList.add("animada");
        }
    }

    // Entrada escalonada de las tarjetas
    document.querySelectorAll(".cards").forEach((grupo) => {
        grupo.querySelectorAll(".card").forEach((tarjeta, indice) => {
            tarjeta.style.setProperty("--retraso", `${indice * 120}ms`);
        });
    });
});
