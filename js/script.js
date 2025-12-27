// URL de la planilla publicada como CSV
const URL_BASE = "https://docs.google.com/spreadsheets/d/e/2PACX-1vS5unQ0qhkZQqU5D-8onMPaDQ9oomni29De5Ig0sezkdCnJ446YLUnaKZDLVwc_lcCUEG-LPD13GrOm/pub?output=csv";
const URL_CSV = `${URL_BASE}&t=${new Date().getTime()}`;

let ofertasGlobales = [];

async function cargarDatos() {
    try {
        const respuesta = await fetch(URL_CSV);
        const data = await respuesta.text();
        const filas = data.split(/\r?\n/).map(f => f.trim()).filter(f => f.length > 0);
        const datosSinCabecera = filas.slice(1);

        ofertasGlobales = datosSinCabecera.map(fila => {
            // Detectar si usa , o ; (común en Argentina)
            let c = fila.includes(';') ? fila.split(';') : fila.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
            
            return {
                distrito:    c[0]?.replace(/"/g, '').trim(), // A
                curso:       c[1]?.replace(/"/g, '').trim(), // B
                institucion: c[2]?.replace(/"/g, '').trim(), // C
                dia:         c[3]?.replace(/"/g, '').trim(), // D
                horario:     c[4]?.replace(/"/g, '').trim(), // E
                inicio:      c[5]?.replace(/"/g, '').trim(), // F
                cierre:      c[6]?.replace(/"/g, '').trim(), // G
                revista:     c[7]?.replace(/"/g, '').trim(), // H
                link:        c[8]?.replace(/"/g, '').trim(), // I
                ubicacion:   c[9]?.replace(/"/g, '').trim()  // J
            };
        }).filter(o => o.curso);

        actualizarFiltroCursos();
        renderizar(ofertasGlobales);
    } catch (e) {
        console.error("Error cargando planilla:", e);
        document.getElementById('listaOfertas').innerHTML = `<p class="text-center">Error al conectar con los datos.</p>`;
    }
}

function actualizarFiltroCursos() {
    const selector = document.getElementById('filtroCurso');
    selector.innerHTML = '<option value="">Todos los Cursos</option>';
    const cursos = [...new Set(ofertasGlobales.map(o => o.curso))].sort();
    cursos.forEach(c => {
        const op = document.createElement('option');
        op.value = c;
        op.textContent = c;
        selector.appendChild(op);
    });
}

function renderizar(datos) {
    const contenedor = document.getElementById('listaOfertas');
    contenedor.innerHTML = '';
    const hoy = new Date();
    hoy.setHours(0,0,0,0);

    if (datos.length === 0) {
        contenedor.innerHTML = '<p class="text-center py-4">No hay cargos informados para esta búsqueda.</p>';
        return;
    }

    datos.forEach(o => {
        // Lógica de cierre automático
        let finalizado = false;
        if (o.cierre) {
            const partes = o.cierre.split('/');
            const anio = partes[2]?.length === 2 ? "20" + partes[2] : partes[2];
            const fechaCierre = new Date(anio, partes[1] - 1, partes[0]);
            if (hoy > fechaCierre) finalizado = true;
        }

        const botonHTML = finalizado 
            ? `<div class="btn-finalizado">CONCURSO FINALIZADO</div>`
            : `<a href="${o.link || '#'}" target="_blank" class="btn-comunicado">VER COMUNICADO / SAD</a>`;

        const ubicacionHTML = o.ubicacion 
            ? `<a href="${o.ubicacion}" target="_blank" class="btn-mapa">📍 VER UBICACIÓN EN MAPA</a>` 
            : '';

        contenedor.innerHTML += `
            <div class="col-md-6 mb-4">
                <div class="card-oferta shadow-sm ${finalizado ? 'finalizado-estilo' : ''}">
                    <h3>${o.curso}</h3>
                    <p class="mb-1"><strong>Distrito:</strong> ${o.distrito}</p>
                    <p class="mb-1"><strong>Institución:</strong> ${o.institucion}</p>
                    <p class="mb-1"><strong>Revista:</strong> ${o.revista || 'A confirmar'}</p>
                    <hr class="my-2">
                    <p class="mb-1"><strong>Días:</strong> ${o.dia || 'A confirmar'}</p>
                    <p class="mb-1"><strong>Horario:</strong> ${o.horario || 'A confirmar'}</p>
                    
                    ${ubicacionHTML}

                    <div class="periodo-box">
                        <div><strong>Inicio de postulación:</strong> ${o.inicio}</div>
                        <div><strong>Cierre de postulación:</strong> ${o.cierre}</div>
                    </div>
                    ${botonHTML}
                </div>
            </div>`;
    });
}

document.getElementById('btnBuscar').onclick = () => {
    const d = document.getElementById('filtroDistrito').value;
    const c = document.getElementById('filtroCurso').value;
    const filtrados = ofertasGlobales.filter(o => 
        (d === "" || o.distrito.toLowerCase() === d.toLowerCase()) && 
        (c === "" || o.curso.toLowerCase() === c.toLowerCase())
    );
    renderizar(filtrados);
};

window.onload = cargarDatos;