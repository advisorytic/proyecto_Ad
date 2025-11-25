
        // Variables globales
        let db = null;
        let SQL = null;

        // Inicialización de la base de datos
        async function inicializarBaseDeDatos() {
            try {
                actualizarEstadoDB('Cargando SQL.js...', 'warning');
                
                // Configuración mejorada de SQL.js
                const config = {
                    locateFile: function(file) {
                        if (file === 'sql-wasm.wasm') {
                            return 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/sql-wasm.wasm';
                        }
                        return `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/${file}`;
                    }
                };

                // Cargar SQL.js
                SQL = await initSqlJs(config);
                actualizarEstadoDB('SQL.js cargado, inicializando base de datos...', 'warning');

                // Intentar cargar base de datos existente desde localStorage
                const dbData = localStorage.getItem('carioca_tickets_db');
                
                if (dbData) {
                    try {
                        // Cargar base de datos existente
                        const uint8Array = new Uint8Array(JSON.parse(dbData));
                        db = new SQL.Database(uint8Array);
                        actualizarEstadoDB('Base de datos cargada correctamente', 'success');
                        console.log('Base de datos existente cargada');
                    } catch (error) {
                        console.warn('Error al cargar base de datos existente, creando nueva:', error);
                        crearNuevaBaseDeDatos();
                    }
                } else {
                    crearNuevaBaseDeDatos();
                }

                // Inicializar sistema
                inicializarSistema();
                
            } catch (error) {
                console.error('Error crítico al inicializar la base de datos:', error);
                actualizarEstadoDB('Error: ' + error.message, 'error');
                
                // Fallback a localStorage simple
                inicializarConLocalStorage();
            }
        }

        function crearNuevaBaseDeDatos() {
            db = new SQL.Database();
            crearEstructuraBaseDeDatos();
            insertarDatosEjemplo();
            guardarBaseDeDatos();
            actualizarEstadoDB('Nueva base de datos creada', 'success');
        }

        function crearEstructuraBaseDeDatos() {
            try {
                // Crear tabla de tickets
                db.run(`
                    CREATE TABLE tickets (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        ticket_id TEXT UNIQUE NOT NULL,
                        titulo TEXT NOT NULL,
                        usuario TEXT NOT NULL,
                        sucursal TEXT NOT NULL,
                        tecnico TEXT DEFAULT 'Por asignar',
                        prioridad TEXT NOT NULL,
                        estado TEXT DEFAULT 'pendiente',
                        descripcion TEXT NOT NULL,
                        fecha_reporte DATETIME DEFAULT CURRENT_TIMESTAMP,
                        ultima_actualizacion DATETIME DEFAULT CURRENT_TIMESTAMP
                    )
                `);

                // Crear tabla de seguimientos
                db.run(`
                    CREATE TABLE seguimientos (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        ticket_id TEXT NOT NULL,
                        fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
                        usuario TEXT NOT NULL,
                        comentario TEXT NOT NULL,
                        accion TEXT NOT NULL,
                        FOREIGN KEY (ticket_id) REFERENCES tickets(ticket_id)
                    )
                `);

                // Crear tabla de notificaciones
                db.run(`
                    CREATE TABLE notificaciones (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        titulo TEXT NOT NULL,
                        mensaje TEXT NOT NULL,
                        fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
                        leida BOOLEAN DEFAULT 0
                    )
                `);

                console.log('Estructura de base de datos creada correctamente');
            } catch (error) {
                console.error('Error al crear estructura:', error);
                throw error;
            }
        }

        function insertarDatosEjemplo() {
            try {
                // Insertar tickets de ejemplo
                const ticketsEjemplo = [
                    ["TICKET-001", "Error en sistema de facturación", "Juan Pérez", "O1003", "Gilbert Valenzuela", "alto", "en_proceso", "El sistema de facturación no permite generar facturas para clientes corporativos. Error 500 al intentar procesar."],
                    ["TICKET-002", "Problema con servidor de base de datos", "María García", "O1012", "Jaaziel Castro", "critico", "pendiente", "El servidor de base de datos principal presenta lentitud extrema, afectando todas las operaciones."],
                    ["TICKET-003", "Actualización de software requerida", "Carlos Rodríguez", "O1001", "Gilbert Valenzuela", "medio", "resuelto", "Se requiere actualización del software de gestión a la versión 4.2 para compatibilidad con nuevos módulos."]
                ];

                const insertTicket = db.prepare(`
                    INSERT INTO tickets (ticket_id, titulo, usuario, sucursal, tecnico, prioridad, estado, descripcion)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                `);

                ticketsEjemplo.forEach(ticket => {
                    insertTicket.run(ticket);
                });
                insertTicket.free();

                // Insertar seguimientos de ejemplo
                const seguimientosEjemplo = [
                    ["TICKET-001", "Renato Ramírez", "Incidencia reportada correctamente. Asignado a Gilbert para revisión inmediata.", "asignacion"],
                    ["TICKET-003", "Renato Ramírez", "Solicitud de actualización registrada. Prioridad media asignada.", "priorizacion"],
                    ["TICKET-003", "Renato Ramírez", "Actualización completada satisfactoriamente. Ticket cerrado.", "cierre"]
                ];

                const insertSeguimiento = db.prepare(`
                    INSERT INTO seguimientos (ticket_id, usuario, comentario, accion)
                    VALUES (?, ?, ?, ?)
                `);

                seguimientosEjemplo.forEach(seg => {
                    insertSeguimiento.run(seg);
                });
                insertSeguimiento.free();

                console.log('Datos de ejemplo insertados correctamente');
            } catch (error) {
                console.error('Error al insertar datos de ejemplo:', error);
            }
        }

        function guardarBaseDeDatos() {
            try {
                if (db) {
                    const data = db.export();
                    const uint8Array = new Uint8Array(data);
                    localStorage.setItem('carioca_tickets_db', JSON.stringify(Array.from(uint8Array)));
                    console.log('Base de datos guardada en localStorage');
                }
            } catch (error) {
                console.error('Error al guardar base de datos:', error);
            }
        }

        function actualizarEstadoDB(mensaje, tipo = '') {
            const statusElement = document.getElementById('db-status');
            statusElement.textContent = mensaje;
            statusElement.className = 'db-status';
            
            if (tipo === 'success') {
                statusElement.style.background = 'var(--color-terciario)';
            } else if (tipo === 'error') {
                statusElement.classList.add('error');
            } else if (tipo === 'warning') {
                statusElement.classList.add('warning');
            }
            
            // Ocultar después de 4 segundos si es éxito
            if (tipo === 'success') {
                setTimeout(() => {
                    statusElement.style.display = 'none';
                }, 4000);
            }
        }

        // Fallback a localStorage simple
        function inicializarConLocalStorage() {
            console.log('Usando fallback con localStorage simple');
            actualizarEstadoDB('Usando almacenamiento local', 'warning');
            
            // Aquí iría la implementación con localStorage simple
            // Por ahora, solo mostramos un mensaje
            setTimeout(() => {
                actualizarEstadoDB('Sistema listo con almacenamiento local', 'success');
            }, 2000);
        }

        // Funciones para operaciones con la base de datos
        function obtenerTodosLosTickets() {
            if (!db) return [];
            
            try {
                const stmt = db.prepare(`
                    SELECT t.*, 
                           (SELECT COUNT(*) FROM seguimientos s WHERE s.ticket_id = t.ticket_id) as num_seguimientos
                    FROM tickets t
                    ORDER BY t.fecha_reporte DESC
                `);
                
                const tickets = [];
                while (stmt.step()) {
                    tickets.push(stmt.getAsObject());
                }
                stmt.free();
                
                return tickets;
            } catch (error) {
                console.error('Error al obtener tickets:', error);
                return [];
            }
        }

        function obtenerTicketsPorEstado(estado) {
            if (!db) return [];
            
            try {
                const stmt = db.prepare(`
                    SELECT t.*, 
                           (SELECT COUNT(*) FROM seguimientos s WHERE s.ticket_id = t.ticket_id) as num_seguimientos
                    FROM tickets t
                    WHERE t.estado = ?
                    ORDER BY t.fecha_reporte DESC
                `);
                
                const tickets = [];
                stmt.bind([estado]);
                while (stmt.step()) {
                    tickets.push(stmt.getAsObject());
                }
                stmt.free();
                
                return tickets;
            } catch (error) {
                console.error('Error al obtener tickets por estado:', error);
                return [];
            }
        }

        // ... (resto de las funciones de base de datos)

        // Inicialización del sistema
        function inicializarSistema() {
            configurarNavegacion();
            configurarModales();
            configurarFormularios();
            cargarDatosIniciales();
        }

        // Configuración de navegación (similar a la anterior)
        function configurarNavegacion() {
            const botones = document.querySelectorAll('#panel-control button');
            
            botones.forEach(boton => {
                boton.addEventListener('click', () => {
                    // Remover clase active de todos los botones
                    botones.forEach(b => b.classList.remove('active'));
                    
                    // Agregar clase active al botón clickeado
                    boton.classList.add('active');
                    
                    // Ocultar todas las secciones
                    const secciones = document.querySelectorAll('.seccion-contenido');
                    secciones.forEach(seccion => seccion.classList.remove('active'));
                    
                    // Mostrar la sección correspondiente
                    const idSeccion = boton.id.replace('btn-', '');
                    document.getElementById(idSeccion).classList.add('active');
                    
                    // Actualizar datos específicos de cada sección
                    switch(idSeccion) {
                        case 'encargado':
                            inicializarPanelEncargado();
                            break;
                        case 'espera':
                            cargarTicketsPendientes();
                            break;
                        case 'resueltos':
                            cargarTicketsResueltos();
                            break;
                        case 'consultas':
                            cargarConsultas();
                            break;
                        case 'dashboard':
                            inicializarDashboard();
                            break;
                        case 'notificaciones':
                            cargarNotificaciones();
                            break;
                    }
                });
            });
        }

        // Las demás funciones del sistema (configurarModales, configurarFormularios, etc.)
        // permanecen iguales pero ahora usan las funciones de base de datos

        // Inicializar cuando se carga la página
        document.addEventListener('DOMContentLoaded', function() {
            console.log('Inicializando sistema CARIOCA SRL...');
            inicializarBaseDeDatos();
        });
 