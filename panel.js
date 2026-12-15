/// Panel.js Ian Act

if (sessionStorage.getItem("sesionRiego") !== "activa") {
    window.location.replace("login.html");
}

let riegoActivo = false;
let nivelAgua = 78;
let consumo = 0;

let humedades = [45, 32, 60, 25, 52];
let temperaturas = [24.5, 26.0, 23.8, 29.1, 25.3];
let humedadesAmb = [55, 58, 52, 61, 56];

let puertoSerial = null;
let lectorSerial = null;
let escritorSerial = null;
let esp32Conectado = false;

const modoRiego = document.getElementById("modoRiego");
const botonRiego = document.getElementById("botonRiego");
const listaHistorial = document.getElementById("listaHistorial");

function actualizarFechaHora() {
    const fecha = document.getElementById("fechaHora");

    if (fecha) {
        fecha.textContent = new Date().toLocaleString("es-MX", {
            dateStyle: "medium",
            timeStyle: "medium"
        });
    }
}

actualizarFechaHora();
setInterval(actualizarFechaHora, 1000);

function registrarEvento(titulo, detalle) {
    if (!listaHistorial) return;

    const vacio = listaHistorial.querySelector(".historial-vacio");

    if (vacio) {
        vacio.remove();
    }

    const evento = document.createElement("div");
    evento.className = "evento-historial";

    const nombre = document.createElement("strong");
    nombre.textContent = titulo;

    const descripcion = document.createElement("span");
    descripcion.textContent =
        new Date().toLocaleTimeString("es-MX") + " · " + detalle;

    evento.append(nombre, descripcion);
    listaHistorial.prepend(evento);

    while (listaHistorial.children.length > 30) {
        listaHistorial.lastElementChild.remove();
    }
}

function actualizarHumedad(numero, valor) {
    const lectura = document.getElementById("humedad" + numero);
    const barra = document.getElementById("barraHumedad" + numero);
    const estado = document.getElementById("estadoHumedad" + numero);

    if (!lectura || !barra || !estado) return;

    valor = Math.max(0, Math.min(100, Number(valor)));

    lectura.textContent = valor.toFixed(0) + "%";
    barra.style.width = valor + "%";

    let color;
    let texto;

    if (valor < 30) {
        color = "#ef5350";
        texto = "Suelo seco";
    } else if (valor < 40) {
        color = "#ffb74d";
        texto = "Humedad baja";
    } else if (valor <= 70) {
        color = "#66bb6a";
        texto = "Humedad adecuada";
    } else {
        color = "#42bde8";
        texto = "Exceso de humedad";
    }

    barra.style.background = color;
    estado.style.color = color;
    estado.textContent = texto;
}

function actualizarTemperatura(numero, valor) {
    const lectura = document.getElementById("temperatura" + numero);
    const barra = document.getElementById("barraTemperatura" + numero);
    const estado = document.getElementById("estadoTemperatura" + numero);

    if (!lectura || !barra || !estado) return;

    valor = Number(valor);

    lectura.textContent = valor.toFixed(1) + " °C";

    const porcentaje = Math.max(0, Math.min(100, valor / 50 * 100));
    barra.style.width = porcentaje + "%";

    let color;
    let texto;

    if (valor < 15) {
        color = "#42bde8";
        texto = "Temperatura fría";
    } else if (valor <= 28) {
        color = "#66bb6a";
        texto = "Temperatura normal";
    } else if (valor <= 35) {
        color = "#ff9f43";
        texto = "Temperatura alta";
    } else {
        color = "#ef5350";
        texto = "Temperatura muy alta";
    }

    barra.style.background = color;
    estado.style.color = color;
    estado.textContent = texto;
}

function actualizarHumedadAmb(numero, valor) {
    const lectura = document.getElementById("humedadAmb" + numero);
    const barra = document.getElementById("barraHumedadAmb" + numero);
    const estado = document.getElementById("estadoHumedadAmb" + numero);

    if (!lectura || !barra || !estado) return;

    valor = Math.max(0, Math.min(100, Number(valor)));

    lectura.textContent = valor.toFixed(0) + "%";
    barra.style.width = valor + "%";

    let color;
    let texto;

    if (valor < 35) {
        color = "#ef5350";
        texto = "Ambiente seco";
    } else if (valor < 45) {
        color = "#ffb74d";
        texto = "Humedad ambiental baja";
    } else if (valor <= 75) {
        color = "#66bb6a";
        texto = "Humedad ambiental adecuada";
    } else {
        color = "#42bde8";
        texto = "Ambiente muy húmedo";
    }

    barra.style.background = color;
    estado.style.color = color;
    estado.textContent = texto;
}

function actualizarTodosLosSensores() {
    for (let i = 0; i < 5; i++) {
        actualizarHumedad(i + 1, humedades[i]);
        actualizarTemperatura(i + 1, temperaturas[i]);
        actualizarHumedadAmb(i + 1, humedadesAmb[i]);
    }
}

function variarLectura(valor, variacion, minimo, maximo) {
    const cambio = (Math.random() * variacion * 2) - variacion;

    return Math.max(
        minimo,
        Math.min(maximo, valor + cambio)
    );
}

function simularSensores() {
    for (let i = 0; i < 5; i++) {
        if (riegoActivo) {
            humedades[i] = variarLectura(humedades[i], 2, 10, 95);
        } else {
            humedades[i] = variarLectura(humedades[i], 3, 10, 95);
        }

        temperaturas[i] = variarLectura(temperaturas[i], 0.8, 10, 42);
        humedadesAmb[i] = variarLectura(humedadesAmb[i], 2, 20, 90);
    }

    actualizarTodosLosSensores();
    evaluarRiegoAutomatico();
}

function actualizarDeposito() {
    const nivel = document.getElementById("nivelAgua");
    const agua = document.getElementById("aguaVisual");
    const porcentaje = document.getElementById("porcentajeDeposito");
    const barra = document.getElementById("barraAgua");
    const estado = document.getElementById("estadoAgua");
    const consumoTexto = document.getElementById("consumo");
    const barraConsumo = document.getElementById("barraConsumo");

    if (nivel) nivel.textContent = nivelAgua;
    if (agua) agua.style.height = nivelAgua + "%";
    if (porcentaje) porcentaje.textContent = nivelAgua + "%";
    if (barra) barra.style.width = nivelAgua + "%";

    let colorAgua;
    let textoAgua;

    if (nivelAgua < 20) {
        colorAgua = "#e45b52";
        textoAgua = "Nivel crítico";
    } else if (nivelAgua < 45) {
        colorAgua = "#ffb74d";
        textoAgua = "Nivel bajo";
    } else {
        colorAgua = "#52c9e8";
        textoAgua = "Nivel suficiente";
    }

    if (agua) {
        agua.style.background =
            "linear-gradient(180deg, " + colorAgua + ", #07547d)";
    }

    if (barra) barra.style.background = colorAgua;

    if (estado) {
        estado.textContent = textoAgua;
        estado.style.color = colorAgua;
    }

    if (consumoTexto) {
        consumoTexto.textContent = consumo.toFixed(1);
    }

    if (barraConsumo) {
        barraConsumo.style.width =
            Math.min(consumo / 20 * 100, 100) + "%";
    }
}

function actualizarInterfaz() {
    const estadoSistema = document.getElementById("estadoSistema");
    const textoSistema = document.getElementById("textoSistema");
    const textoControl = document.getElementById("textoControl");
    const etiquetaRiego = document.getElementById("etiquetaRiego");
    const iconoGota = document.getElementById("iconoGota");
    const indicadorRiego = document.querySelector(".indicador-riego");
    const notaControl = document.getElementById("notaControl");

    if (estadoSistema) {
        estadoSistema.textContent =
            riegoActivo ? "Riego en funcionamiento" : "Riego detenido";
    }

    if (textoSistema) {
        textoSistema.textContent = riegoActivo
            ? (esp32Conectado ? "Bomba física activada desde ESP32." : "El sistema de demostración está regando.")
            : "El sistema está listo para funcionar.";
    }

    if (textoControl) {
        textoControl.textContent =
            riegoActivo ? "Riego activado" : "Sistema detenido";
    }

    if (etiquetaRiego) {
        etiquetaRiego.textContent = riegoActivo ? "ACTIVO" : "INACTIVO";
    }

    if (iconoGota) {
        iconoGota.textContent = riegoActivo ? "💧" : "◌";
    }

    if (indicadorRiego) {
        indicadorRiego.classList.toggle("activo", riegoActivo);
    }

    if (botonRiego) {
        botonRiego.textContent =
            riegoActivo ? "Detener riego" : "Activar riego";

        botonRiego.disabled = modoRiego.value === "automatico";
    }

    if (notaControl) {
        if (modoRiego.value === "automatico") {
            notaControl.textContent =
                "Modo automático: el riego se activa cuando la humedad promedio es inferior al 35% y se detiene al llegar al 60%.";
        } else {
            notaControl.textContent = esp32Conectado
                ? "Modo manual conectado por USB: activa o detén la bomba física con el botón."
                : "Modo manual: activa o detén el riego con el botón. Conecta el ESP32 por USB para lecturas en vivo.";
        }
    }

    actualizarDeposito();
}

async function enviarComandoESP32(comando) {
    if (!esp32Conectado || !escritorSerial) return;

    try {
        const datos = new TextEncoder().encode(comando);
        await escritorSerial.write(datos);
    } catch (error) {
        console.error("Error enviando orden al ESP32:", error);
    }
}

function cambiarRiego(activar, motivo) {
    if (activar && nivelAgua <= 0) {
        riegoActivo = false;
        enviarComandoESP32("0");
        actualizarInterfaz();

        registrarEvento(
            "Riego bloqueado",
            "El depósito está vacío."
        );

        return;
    }

    if (activar === riegoActivo) {
        actualizarInterfaz();
        return;
    }

    riegoActivo = activar;
    enviarComandoESP32(activar ? "1" : "0");

    actualizarInterfaz();

    registrarEvento(
        activar ? "Riego activado" : "Riego detenido",
        motivo
    );
}

botonRiego.addEventListener("click", function() {
    if (modoRiego.value !== "manual") return;

    cambiarRiego(
        !riegoActivo,
        "Acción realizada en modo manual."
    );
});

modoRiego.addEventListener("change", function() {
    if (modoRiego.value === "automatico") {
        registrarEvento(
            "Modo automático",
            "El sistema evaluará las cinco zonas de humedad."
        );

        evaluarRiegoAutomatico();
    } else {
        cambiarRiego(false, "Cambio a modo manual.");

        registrarEvento(
            "Modo manual",
            "El usuario controla el riego."
        );
    }

    actualizarInterfaz();
});

function evaluarRiegoAutomatico() {
    if (modoRiego.value !== "automatico") return;

    let sumaHumedad = 0;

    for (let i = 0; i < 5; i++) {
        sumaHumedad += humedades[i];
    }

    const humedadPromedio = sumaHumedad / 5;

    if (humedadPromedio < 35 && nivelAgua > 0) {
        cambiarRiego(
            true,
            "La humedad promedio de las zonas es inferior al 35%."
        );
    } else if (humedadPromedio >= 60 && riegoActivo) {
        cambiarRiego(
            false,
            "La humedad promedio alcanzó el 60%."
        );
    }

    if (nivelAgua <= 0 && riegoActivo) {
        cambiarRiego(
            false,
            "El depósito se quedó sin agua."
        );
    }
}

function procesarTramaESP32(linea) {
    try {
        const datos = JSON.parse(linea);

        if (Array.isArray(datos.temp) && datos.temp.length === 5) {
            temperaturas = datos.temp.map(Number);
        }

        if (Array.isArray(datos.hum) && datos.hum.length === 5) {
            humedadesAmb = datos.hum.map(Number);
        }

        if (Array.isArray(datos.tierra) && datos.tierra.length === 5) {
            humedades = datos.tierra.map(Number);
        }

        actualizarTodosLosSensores();
        evaluarRiegoAutomatico();
        actualizarInterfaz();
    } catch (e) {
    }
}

async function leerBucleSerial() {
    const decodificador = new TextDecoderStream();
    puertoSerial.readable.pipeTo(decodificador.writable);
    lectorSerial = decodificador.readable.getReader();

    let buffer = "";

    try {
        while (true) {
            const { value, done } = await lectorSerial.read();
            if (done) break;

            if (value) {
                buffer += value;
                const lineas = buffer.split("\n");
                buffer = lineas.pop();

                for (const linea of lineas) {
                    const limpia = linea.trim();
                    if (limpia.startsWith("{") && limpia.endsWith("}")) {
                        procesarTramaESP32(limpia);
                    }
                }
            }
        }
    } catch (error) {
        console.error("Lectura USB interrumpida:", error);
    } finally {
        esp32Conectado = false;
        actualizarBotonUSB();
        actualizarInterfaz();
    }
}

async function alternarConexionESP32() {
    if (!("serial" in navigator)) {
        alert("Usa Google Chrome o Microsoft Edge en computadora para conectar el ESP32 por USB.");
        return;
    }

    if (esp32Conectado) {
        try {
            if (lectorSerial) await lectorSerial.cancel();
            if (escritorSerial) escritorSerial.releaseLock();
            if (puertoSerial) await puertoSerial.close();
        } catch (e) {
        }

        esp32Conectado = false;
        puertoSerial = null;
        actualizarBotonUSB();
        actualizarInterfaz();
        registrarEvento("ESP32 desconectado", "El panel volvió al modo de respaldo local.");
        return;
    }

    try {
        puertoSerial = await navigator.serial.requestPort();
        await puertoSerial.open({ baudRate: 115200 });

        escritorSerial = puertoSerial.writable.getWriter();
        esp32Conectado = true;

        actualizarBotonUSB();
        actualizarInterfaz();
        registrarEvento("ESP32 conectado por USB", "Recibiendo lecturas en vivo del invernadero.");

        leerBucleSerial();
    } catch (error) {
        console.error("No se conectó el puerto serial:", error);
    }
}

function crearBotonUSB() {
    if (!botonRiego || !("serial" in navigator)) return;

    const btnUSB = document.createElement("button");
    btnUSB.id = "btnConectarESP32";
    btnUSB.type = "button";
    btnUSB.className = botonRiego.className;
    btnUSB.style.marginTop = "10px";
    btnUSB.style.background = "#1e88e5";
    btnUSB.textContent = "Conectar ESP32 (USB)";

    btnUSB.addEventListener("click", alternarConexionESP32);
    botonRiego.parentNode.insertBefore(btnUSB, botonRiego.nextSibling);
}

function actualizarBotonUSB() {
    const btnUSB = document.getElementById("btnConectarESP32");
    if (!btnUSB) return;

    if (esp32Conectado) {
        btnUSB.textContent = "ESP32 Conectado (USB)";
        btnUSB.style.background = "#2e7d32";
    } else {
        btnUSB.textContent = "Conectar ESP32 (USB)";
        btnUSB.style.background = "#1e88e5";
    }
}

document.getElementById("actualizarSensores")
    .addEventListener("click", function() {
        if (!esp32Conectado) {
            simularSensores();
        } else {
            actualizarTodosLosSensores();
        }

        registrarEvento(
            "Sensores actualizados",
            esp32Conectado
                ? "Lecturas sincronizadas con el ESP32."
                : "Se generaron nuevas lecturas de demostración."
        );

        actualizarInterfaz();
    });

document.getElementById("limpiarHistorial")
    .addEventListener("click", function() {
        listaHistorial.replaceChildren();

        const vacio = document.createElement("p");
        vacio.className = "historial-vacio";
        vacio.textContent = "No hay eventos registrados.";

        listaHistorial.appendChild(vacio);
    });

document.getElementById("cerrarSesion")
    .addEventListener("click", function() {
        sessionStorage.removeItem("sesionRiego");
        window.location.replace("login.html");
    });

crearBotonUSB();
actualizarTodosLosSensores();
actualizarInterfaz();

registrarEvento(
    "Sistema iniciado",
    "Panel preparado. Conecta el ESP32 por USB o usa el modo local."
);

setInterval(function() {
    if (!esp32Conectado) {
        simularSensores();
    }

    if (riegoActivo) {
        nivelAgua = Math.max(0, nivelAgua - 1);
        consumo += 0.2;
    }

    actualizarInterfaz();
}, 3000);
