import { useMemo, useRef, useState } from "react";
import { doc, setDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import {
  BOX_NAVIDAD_COLLECTION,
  BOX_NAVIDAD_PACKAGES,
  BOX_NAVIDAD_WHATSAPP,
} from "../config/navidadBox";
import "../styles/NavidadBox.css";

const formatPrice = (value) =>
  `$${Number(value || 0).toLocaleString("es-AR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;

const toSlug = (value) =>
  String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const buildOrderId = (nombre) =>
  `box-navidad-${toSlug(nombre) || "pedido"}-${Date.now()}`;

function NavidadBoxPage() {
  const [selectedId, setSelectedId] = useState(
    BOX_NAVIDAD_PACKAGES[0]?.id || "",
  );
  const [nombre, setNombre] = useState("");
  const [dni, setDni] = useState("");
  const [correo, setCorreo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [direccion, setDireccion] = useState("");
  const [departamento, setDepartamento] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [codigoPostal, setCodigoPostal] = useState("");
  const [notas, setNotas] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const formRef = useRef(null);

  const selectedBox = useMemo(
    () => BOX_NAVIDAD_PACKAGES.find((box) => box.id === selectedId) || null,
    [selectedId],
  );

  const selectPackage = (id) => {
    setSelectedId(id);
    setError(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const validate = () => {
    if (!nombre.trim()) return "Ingresá tu nombre completo";
    if (!dni.trim()) return "Ingresá tu DNI";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
      return "Ingresá un email válido";
    }
    if (!telefono.trim()) return "Ingresá tu teléfono";
    if (!direccion.trim()) return "Ingresá tu dirección";
    if (!ciudad.trim()) return "Ingresá tu ciudad";
    if (!codigoPostal.trim()) return "Ingresá tu código postal";
    return null;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selectedBox) {
      setError("La caja no está disponible para la compra en este momento");
      return;
    }

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    const checkoutUrl = String(selectedBox.paymentLink || "").trim();
    if (!checkoutUrl) {
      setError(
        "La caja todavía no está disponible para la compra. Probá nuevamente en unos minutos.",
      );
      return;
    }

    if (!/^https?:\/\//i.test(checkoutUrl)) {
      setError(
        "El link de pago de la caja no es válido. Escribinos por WhatsApp para completar la compra.",
      );
      return;
    }

    setError(null);
    setLoading(true);

    try {
      await setDoc(doc(db, BOX_NAVIDAD_COLLECTION, buildOrderId(nombre)), {
        boxId: selectedBox.id,
        boxNombre: selectedBox.nombre,
        precio: selectedBox.precio,
        cliente: nombre.trim(),
        dni: dni.trim(),
        telefono: telefono.trim(),
        correo: correo.trim().toLowerCase(),
        direccion: direccion.trim(),
        departamento: departamento.trim(),
        ciudad: ciudad.trim(),
        codigoPostal: codigoPostal.trim(),
        notas: notas.trim(),
        estado: "pendiente_pago",
        fechaAlta: new Date().toISOString(),
      });
    } catch (saveError) {
      console.error("No se pudo guardar el pedido de Box Navidad:", saveError);
      setError(
        "No pudimos registrar tu pedido. Revisá tu conexión e intentá nuevamente.",
      );
      setLoading(false);
      return;
    }

    try {
      window.location.assign(checkoutUrl);
    } catch {
      setError(
        "No se pudo iniciar el pago. Escribinos por WhatsApp para completar la compra.",
      );
      setLoading(false);
    }
  };

  return (
    <div className="nb-container">
      <section className="nb-hero">
        <div className="nb-hero-overlay">
          <span className="nb-hero-kicker">Edición Navidad</span>
          <h1 className="nb-hero-title">Caja Navideña BAWAX</h1>
          <p className="nb-hero-subtitle">
            Para regalar (o regalarte) música.
          </p>
        </div>
      </section>

      <section className="nb-section">
        <h2 className="nb-section-title">La caja navideña de BAWAX</h2>

        <div className="nb-benefits">
          <div className="nb-benefit-card">
            <h3>Vinilo sorpresa</h3>
            <p>Un vinilo de house o techno elegido a mano por nosotros.</p>
          </div>
          <div className="nb-benefit-card">
            <h3>Regalo sorpresa</h3>
            <p>
              Un bolso para llevar tus discos o un limpiador de vinilos.
            </p>
          </div>
          <div className="nb-benefit-card">
            <h3>Envío a todo el país</h3>
            <p>
              Por Andreani. El envío se paga aparte y se coordina por WhatsApp
              después de la compra.
            </p>
          </div>
        </div>

        <div
          className={`nb-packages${
            BOX_NAVIDAD_PACKAGES.length === 1 ? " single" : ""
          }`}
        >
          {BOX_NAVIDAD_PACKAGES.map((box) => {
            const selected = selectedId === box.id;
            return (
              <article
                key={box.id}
                className={`nb-package${selected ? " selected" : ""}${
                  box.destacado ? " featured" : ""
                }`}
              >
                {box.destacado && (
                  <span className="nb-package-badge">Más elegida</span>
                )}
                {box.imagen && (
                  <div className="nb-package-image">
                    <img src={box.imagen} alt={box.nombre} loading="lazy" />
                  </div>
                )}
                <div className="nb-package-content">
                  <h3 className="nb-package-name">{box.nombre}</h3>
                  <p className="nb-package-desc">{box.descripcion}</p>
                  <p className="nb-package-price">{formatPrice(box.precio)}</p>
                  <ul className="nb-package-items">
                    {box.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="nb-package-btn"
                    onClick={() => selectPackage(box.id)}
                    aria-pressed={selected}
                  >
                    {selected ? "Caja seleccionada" : "Quiero esta caja"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="nb-section nb-form-section" ref={formRef}>
        <h2 className="nb-section-title">Completá tus datos</h2>

        <div className="nb-selected-box">
          {selectedBox ? (
            <strong>
              {selectedBox.nombre} · {formatPrice(selectedBox.precio)}
            </strong>
          ) : (
            <span>La caja no está disponible en este momento</span>
          )}

          <div className="nb-form-alert" role="alert">
            <span className="nb-form-alert-icon">!</span>
            <span>
              <strong>Importante:</strong> usá el mismo nombre, DNI y correo
              electrónico asociados a tu cuenta de Mercado Pago para completar
              el pago.
            </span>
          </div>
        </div>

        <form className="nb-form" onSubmit={handleSubmit}>
          <div className="nb-form-card">
            <div className="nb-form-grid">
              <label className="nb-field">
                <span>Nombre completo *</span>
                <input
                  type="text"
                  value={nombre}
                  onChange={(event) => setNombre(event.target.value)}
                  placeholder="Nombre y apellido"
                  disabled={loading}
                  required
                />
              </label>

              <label className="nb-field">
                <span>DNI *</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={dni}
                  onChange={(event) =>
                    setDni(event.target.value.replace(/\D/g, ""))
                  }
                  placeholder="Número de DNI"
                  disabled={loading}
                  required
                />
              </label>

              <label className="nb-field">
                <span>Email *</span>
                <input
                  type="email"
                  value={correo}
                  onChange={(event) => setCorreo(event.target.value)}
                  placeholder="tu@email.com"
                  disabled={loading}
                  required
                />
              </label>

              <label className="nb-field">
                <span>Teléfono *</span>
                <input
                  type="tel"
                  value={telefono}
                  onChange={(event) =>
                    setTelefono(event.target.value.replace(/\D/g, ""))
                  }
                  placeholder="Código de área + número"
                  disabled={loading}
                  required
                />
              </label>

              <label className="nb-field nb-field-full">
                <span>Dirección de envío *</span>
                <input
                  type="text"
                  value={direccion}
                  onChange={(event) => setDireccion(event.target.value)}
                  placeholder="Calle y número"
                  disabled={loading}
                  required
                />
              </label>

              <label className="nb-field">
                <span>Piso y departamento</span>
                <input
                  type="text"
                  value={departamento}
                  onChange={(event) => setDepartamento(event.target.value)}
                  placeholder="Opcional"
                  disabled={loading}
                />
              </label>

              <label className="nb-field">
                <span>Ciudad *</span>
                <input
                  type="text"
                  value={ciudad}
                  onChange={(event) => setCiudad(event.target.value)}
                  placeholder="Ciudad"
                  disabled={loading}
                  required
                />
              </label>

              <label className="nb-field">
                <span>Código postal *</span>
                <input
                  type="text"
                  value={codigoPostal}
                  onChange={(event) => setCodigoPostal(event.target.value)}
                  placeholder="Código postal"
                  disabled={loading}
                  required
                />
              </label>

              <label className="nb-field nb-field-full">
                <span>Dedicatoria para el regalo (opcional)</span>
                <textarea
                  value={notas}
                  onChange={(event) =>
                    setNotas(event.target.value.slice(0, 180))
                  }
                  placeholder="Escribinos el mensaje que querés incluir"
                  maxLength={180}
                  rows={3}
                  disabled={loading}
                />
                <span className="nb-char-count">{notas.length}/180</span>
              </label>
            </div>
          </div>

          {error && (
            <div className="nb-error-banner" role="alert">
              <span className="nb-error-icon">!</span>
              {error}
            </div>
          )}

          <button
            type="submit"
            className="nb-submit"
            disabled={loading || !selectedBox}
          >
            {loading
              ? "Redirigiendo al pago..."
              : selectedBox
                ? `Pagar ${formatPrice(selectedBox.precio)}`
                : "Caja no disponible"}
          </button>

          <p className="nb-form-note">
            Vas a ser redirigido a Mercado Pago para completar el pago de forma
            segura.
          </p>
        </form>

        <p className="nb-help">
          ¿Tenés dudas?{" "}
          <a
            href={`https://wa.me/${BOX_NAVIDAD_WHATSAPP}?text=${encodeURIComponent(
              "Hola BAWAX, tengo una consulta sobre la Caja Navideña",
            )}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Escribinos por WhatsApp
          </a>
        </p>
      </section>
    </div>
  );
}

export default NavidadBoxPage;
