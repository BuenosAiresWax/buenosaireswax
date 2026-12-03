import { useEffect, useMemo, useState } from "react";
import { collection, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import "../styles/adminBoxNavidad.css";

const ESTADOS = {
  reservado: { label: "Reservado", color: "#d8b26e" },
  pendiente_pago: { label: "Iniciado", color: "#eab308" },
  pagado: { label: "Pagado", color: "#22c55e" },
  enviado: { label: "Enviado", color: "#5fd6ff" },
  cancelado: { label: "Cancelado", color: "#ef4444" },
};

const ESTADO_OPCIONES = [
  { value: "reservado", label: "Reservado" },
  { value: "pendiente_pago", label: "Iniciado (sin pago)" },
  { value: "pagado", label: "Pagado" },
  { value: "enviado", label: "Enviado" },
  { value: "cancelado", label: "Cancelado" },
];

const FILTROS = [
  { id: "todos", label: "Todos" },
  { id: "reservados", label: "Reservados" },
  { id: "iniciados", label: "Iniciados" },
  { id: "pagados", label: "Pagados" },
  { id: "enviados", label: "Enviados" },
  { id: "cancelados", label: "Cancelados" },
];

function getEstado(pedido) {
  return pedido?.estado && ESTADOS[pedido.estado]
    ? pedido.estado
    : "pendiente_pago";
}

function formatPrecio(value) {
  return Number(value || 0).toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  });
}

function formatFecha(iso, conHora = false) {
  if (!iso) return "—";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "—";
  return fecha.toLocaleString("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(conHora ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

function direccionCompleta(pedido) {
  return [
    pedido?.direccion,
    pedido?.departamento,
    pedido?.ciudad,
    pedido?.codigoPostal,
  ]
    .filter(Boolean)
    .join(", ");
}

export default function AdminBoxNavidad() {
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtro, setFiltro] = useState("todos");
  const [busqueda, setBusqueda] = useState("");
  const [expandido, setExpandido] = useState(null);
  const [actualizando, setActualizando] = useState(null);
  const [ultimaActualizacion, setUltimaActualizacion] = useState(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "boxnavidad"),
      (snap) => {
        const items = snap.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));
        items.sort((a, b) => {
          const fechaA = new Date(a.fechaAlta || 0).getTime();
          const fechaB = new Date(b.fechaAlta || 0).getTime();
          return fechaB - fechaA;
        });
        setPedidos(items);
        setLoading(false);
        setError(null);
        setUltimaActualizacion(new Date());
      },
      (err) => {
        console.error("Error cargando boxnavidad:", err);
        setError(
          "No se pudieron cargar los pedidos. Verificá tu sesión de admin y los permisos de Firestore.",
        );
        setLoading(false);
      },
    );

    return unsubscribe;
  }, []);

  const stats = useMemo(() => {
    const resumen = {
      total: pedidos.length,
      reservados: 0,
      iniciados: 0,
      pagados: 0,
      enviados: 0,
      cancelados: 0,
      recaudado: 0,
    };

    pedidos.forEach((pedido) => {
      const estado = getEstado(pedido);
      if (estado === "reservado") resumen.reservados += 1;
      if (estado === "pendiente_pago") resumen.iniciados += 1;
      if (estado === "pagado") resumen.pagados += 1;
      if (estado === "enviado") resumen.enviados += 1;
      if (estado === "cancelado") resumen.cancelados += 1;
      if (estado === "pagado" || estado === "enviado") {
        resumen.recaudado += Number(pedido.precio) || 0;
      }
    });

    return resumen;
  }, [pedidos]);

  const pedidosFiltrados = useMemo(() => {
    const consulta = busqueda.trim().toLowerCase();

    return pedidos.filter((pedido) => {
      const estado = getEstado(pedido);
      if (filtro === "reservados" && estado !== "reservado") return false;
      if (filtro === "iniciados" && estado !== "pendiente_pago") return false;
      if (filtro === "pagados" && estado !== "pagado") return false;
      if (filtro === "enviados" && estado !== "enviado") return false;
      if (filtro === "cancelados" && estado !== "cancelado") return false;

      if (!consulta) return true;

      return [
        pedido.cliente,
        pedido.correo,
        pedido.dni,
        pedido.telefono,
        pedido.boxNombre,
        pedido.ciudad,
      ]
        .filter(Boolean)
        .some((valor) => String(valor).toLowerCase().includes(consulta));
    });
  }, [pedidos, filtro, busqueda]);

  const cambiarEstado = async (id, estado) => {
    setActualizando(id);
    setError(null);

    try {
      await updateDoc(doc(db, "boxnavidad", id), {
        estado,
        actualizadoEn: new Date().toISOString(),
      });
    } catch (err) {
      console.error("Error actualizando estado del pedido:", err);
      setError(
        "No se pudo actualizar el estado. Verificá los permisos de Firestore.",
      );
    } finally {
      setActualizando(null);
    }
  };

  if (loading) {
    return (
      <div className="bxa-container">
        <p className="bxa-loading">Cargando pedidos...</p>
      </div>
    );
  }

  return (
    <div className="bxa-container">
      <header className="bxa-header">
        <div>
          <h1 className="bxa-title">Box Navidad · Pedidos</h1>
          <p className="bxa-subtitle">
            Reservas recibidas desde la página Navidad, en tiempo real.
          </p>
        </div>
        <div className="bxa-live">
          <span className="bxa-live-dot" aria-hidden="true" />
          <span>
            {ultimaActualizacion
              ? `Actualizado ${ultimaActualizacion.toLocaleTimeString("es-AR")}`
              : "Conectando..."}
          </span>
        </div>
      </header>

      <div className="bxa-stats">
        <button
          type="button"
          className={`bxa-stat${filtro === "todos" ? " is-selected" : ""}`}
          onClick={() => setFiltro("todos")}
        >
          <span className="bxa-stat-value">{stats.total}</span>
          <span className="bxa-stat-label">Total</span>
        </button>
        <button
          type="button"
          className={`bxa-stat bxa-stat-pending${filtro === "reservados" ? " is-selected" : ""}`}
          onClick={() => setFiltro("reservados")}
        >
          <span className="bxa-stat-value">{stats.reservados}</span>
          <span className="bxa-stat-label">Reservados</span>
        </button>
        <button
          type="button"
          className={`bxa-stat bxa-stat-pending${filtro === "iniciados" ? " is-selected" : ""}`}
          onClick={() => setFiltro("iniciados")}
        >
          <span className="bxa-stat-value">{stats.iniciados}</span>
          <span className="bxa-stat-label">Iniciados</span>
        </button>
        <button
          type="button"
          className={`bxa-stat bxa-stat-paid${filtro === "pagados" ? " is-selected" : ""}`}
          onClick={() => setFiltro("pagados")}
        >
          <span className="bxa-stat-value">{stats.pagados}</span>
          <span className="bxa-stat-label">Pagados</span>
        </button>
        <button
          type="button"
          className={`bxa-stat bxa-stat-sent${filtro === "enviados" ? " is-selected" : ""}`}
          onClick={() => setFiltro("enviados")}
        >
          <span className="bxa-stat-value">{stats.enviados}</span>
          <span className="bxa-stat-label">Enviados</span>
        </button>
        <button
          type="button"
          className={`bxa-stat bxa-stat-cancelled${filtro === "cancelados" ? " is-selected" : ""}`}
          onClick={() => setFiltro("cancelados")}
        >
          <span className="bxa-stat-value">{stats.cancelados}</span>
          <span className="bxa-stat-label">Cancelados</span>
        </button>
        <div className="bxa-stat bxa-stat-revenue">
          <span className="bxa-stat-value">{formatPrecio(stats.recaudado)}</span>
          <span className="bxa-stat-label">Recaudado</span>
        </div>
      </div>

      <div className="bxa-controls">
        <div className="bxa-filters">
          {FILTROS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`bxa-filter${filtro === item.id ? " active" : ""}`}
              onClick={() => setFiltro(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <input
          className="bxa-search"
          type="text"
          placeholder="Buscar por cliente, email, DNI, teléfono o box..."
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
        />
      </div>

      {error && (
        <div className="bxa-error" role="alert">
          {error}
        </div>
      )}

      <div className="bxa-list">
        {pedidosFiltrados.length === 0 ? (
          <div className="bxa-empty">
            {pedidos.length === 0
              ? "Todavía no hay pedidos de Box Navidad en la colección boxnavidad."
              : "No hay pedidos con estos filtros."}
          </div>
        ) : (
          pedidosFiltrados.map((pedido) => {
            const estado = getEstado(pedido);
            const info = ESTADOS[estado];
            const abierto = expandido === pedido.id;

            return (
              <article
                key={pedido.id}
                className={`bxa-row${abierto ? " is-open" : ""}`}
              >
                <button
                  type="button"
                  className="bxa-row-header"
                  onClick={() => setExpandido(abierto ? null : pedido.id)}
                  aria-expanded={abierto}
                >
                  <span className="bxa-row-main">
                    <span className="bxa-row-client">
                      {pedido.cliente || "Sin nombre"}
                    </span>
                    <span className="bxa-row-box">
                      {pedido.boxNombre || "Box Navidad"}
                    </span>
                  </span>
                  <span className="bxa-row-side">
                    <span className="bxa-row-price">
                      {formatPrecio(pedido.precio)}
                    </span>
                    <span className="bxa-row-date">
                      {formatFecha(pedido.fechaAlta)}
                    </span>
                    <span
                      className="bxa-badge"
                      style={{
                        color: info.color,
                        borderColor: info.color,
                        background: `${info.color}1f`,
                      }}
                    >
                      {info.label}
                    </span>
                    <span className="bxa-chevron" aria-hidden="true">
                      {abierto ? "▲" : "▼"}
                    </span>
                  </span>
                </button>

                {abierto && (
                  <div className="bxa-detail">
                    <div className="bxa-detail-grid">
                      <div className="bxa-detail-item">
                        <span className="bxa-detail-label">Email</span>
                        <a href={`mailto:${pedido.correo || ""}`}>
                          {pedido.correo || "—"}
                        </a>
                      </div>
                      <div className="bxa-detail-item">
                        <span className="bxa-detail-label">Teléfono</span>
                        <a
                          href={`https://wa.me/${String(
                            pedido.telefono || "",
                          ).replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {pedido.telefono || "—"}
                        </a>
                      </div>
                      <div className="bxa-detail-item">
                        <span className="bxa-detail-label">DNI</span>
                        <span>{pedido.dni || "—"}</span>
                      </div>
                      <div className="bxa-detail-item">
                        <span className="bxa-detail-label">Box</span>
                        <span>
                          {pedido.boxNombre || "—"} ·{" "}
                          {formatPrecio(pedido.precio)}
                        </span>
                      </div>
                      <div className="bxa-detail-item bxa-detail-full">
                        <span className="bxa-detail-label">
                          Dirección de envío
                        </span>
                        <span>{direccionCompleta(pedido) || "—"}</span>
                      </div>
                      <div className="bxa-detail-item bxa-detail-full">
                        <span className="bxa-detail-label">Dedicatoria</span>
                        <span>{pedido.notas || "—"}</span>
                      </div>
                      <div className="bxa-detail-item">
                        <span className="bxa-detail-label">Fecha del pedido</span>
                        <span>{formatFecha(pedido.fechaAlta, true)}</span>
                      </div>
                      <div className="bxa-detail-item">
                        <span className="bxa-detail-label">ID del pedido</span>
                        <span className="bxa-mono">{pedido.id}</span>
                      </div>
                    </div>

                    <div className="bxa-detail-actions">
                      <label className="bxa-estado">
                        <span>Estado del pedido</span>
                        <select
                          value={estado}
                          onChange={(event) =>
                            cambiarEstado(pedido.id, event.target.value)
                          }
                          disabled={actualizando === pedido.id}
                        >
                          {ESTADO_OPCIONES.map((opcion) => (
                            <option key={opcion.value} value={opcion.value}>
                              {opcion.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      {actualizando === pedido.id && (
                        <span className="bxa-saving">Guardando...</span>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
