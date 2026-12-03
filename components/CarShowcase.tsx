"use client";

import Image from "next/image";
import ResponsiveCmsImage from "./ResponsiveCmsImage";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Car } from "@/lib/cars";
import { getWhatsAppUrl, formatPriceShort } from "@/lib/whatsapp";
import { saveCatalogPosition } from "@/lib/catalog-position";
import { WhatsAppIcon, ArrowRightIcon, ArrowDownIcon, EyeIcon } from "./icons";

type Props = {
  car: Car;
  index: number;
  total: number;
};

/** Corta el texto en el último espacio antes de `max` chars. */
function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.lastIndexOf(" ", max);
  return (cut > max * 0.5 ? text.slice(0, cut) : text.slice(0, max)).trimEnd() + "…";
}

export default function CarShowcase({ car, index, total }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const catalogScrollTopRef = useRef<number | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const openExpanded = () => {
    const root = document.getElementById("showcase-root");
    catalogScrollTopRef.current = root?.scrollTop ?? null;
    setIsExpanded(true);
  };

  const closeExpanded = () => {
    const root = document.getElementById("showcase-root");
    const scrollTop = catalogScrollTopRef.current;
    setIsExpanded(false);

    // El sheet no debe devolver el catálogo al inicio ni convertir el cierre
    // en una navegación. Reaplicamos la posición después de liberar el lock.
    requestAnimationFrame(() => {
      if (root && scrollTop !== null) {
        root.scrollTo({ top: scrollTop, behavior: "auto" });
      }
      expandButtonRef.current?.focus({ preventScroll: true });
    });
  };

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.intersectionRatio > 0.5;
        setIsVisible(visible);
        if (!visible) setIsExpanded(false);
      },
      { threshold: [0, 0.5, 1] }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Bloquea únicamente el scroll del catálogo mientras el sheet está abierto.
  // El scroll interno del panel sigue disponible en celulares.
  useEffect(() => {
    if (!isExpanded) return;

    const root = document.getElementById("showcase-root");
    const previousOverflow = root?.style.overflow ?? "";
    if (root) {
      root.dataset.vehiclePanelOpen = "true";
      root.style.overflow = "hidden";
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeExpanded();
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      if (root) {
        root.style.overflow = previousOverflow;
        delete root.dataset.vehiclePanelOpen;
      }
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isExpanded]);

  const whatsappMsg = `Hola, me interesa el ${car.brand} ${car.model} ${car.variant ?? ""} ${car.year} (${car.price}). ¿Está disponible?`;
  const marcoWhatsAppUrl = getWhatsAppUrl(whatsappMsg, "marco");
  const danielWhatsAppUrl = getWhatsAppUrl(whatsappMsg, "daniel");
  const priceShort = formatPriceShort(car.price);
  const rememberCatalogPosition = () => saveCatalogPosition(car.id);

  return (
    <section
      ref={sectionRef}
      id={car.id}
      className="showcase-section relative bg-ink-950"
      aria-label={`${car.brand} ${car.model} ${car.year}`}
    >
      {/* Fullscreen image */}
      <div className="absolute inset-0">
        <ResponsiveCmsImage
          src={car.image}
          responsiveSrcSet={car.imageSrcSet}
          alt={`${car.brand} ${car.model} ${car.variant ?? ""} ${car.year}`}
          fill
          priority={index === 0 && !car.imageSrcSet}
          fetchPriority={index === 0 ? "high" : undefined}
          loading={index === 0 ? "eager" : "lazy"}
          className={`object-cover transition-transform duration-[3s] ease-out ${
            isVisible ? "scale-105" : "scale-100"
          }`}
          sizes="100vw"
        />
        {/* Mobile: minimal gradient only at very bottom for pill legibility */}
        <div className="absolute inset-x-0 bottom-0 h-32 md:hidden bg-gradient-to-t from-ink-950/70 to-transparent pointer-events-none" />
        {/* Desktop: subtle gradient on info side */}
        <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-ink-950/85 via-ink-950/10 to-transparent" />
        <div className="hidden md:block absolute inset-0 bg-gradient-to-b from-ink-950/20 via-transparent to-ink-950/40" />
      </div>

      {/* Mobile: composición de foto completa. La foto opcional mobileImage
          reemplaza la principal cuando el cliente la cargue en WordPress. */}
      <div className="mobile-image-stage" aria-hidden="true">
        <div className="mobile-image-frame">
          <ResponsiveCmsImage
            src={car.mobileImage ?? car.image}
            responsiveSrcSet={car.mobileImage ? undefined : car.imageSrcSet}
            alt=""
            fill
            sizes="calc(100vw - 2rem)"
            className={`object-contain p-2.5 ${isVisible ? "mobile-vehicle-motion" : ""}`}
          />
          <div className="mobile-image-sheen" />
        </div>
      </div>

      {/* Counter (top-right) */}
      <div
        className={`absolute top-20 right-4 md:top-24 md:right-10 z-30 transition-all duration-700 ${
          isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
        }`}
      >
        <div className="glass-light rounded-full px-3 md:px-5 py-1 md:py-2 flex items-center gap-1.5 md:gap-2">
          <span className="font-display text-base md:text-2xl font-bold text-white leading-none">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="text-ink-500 text-[10px] md:text-xs">/</span>
          <span className="text-ink-300 text-xs md:text-sm font-light">
            {String(total).padStart(2, "0")}
          </span>
        </div>
      </div>

      {/* Badge (top-left) */}
      {car.badge && (
        <div
          className={`absolute top-20 left-4 md:top-24 md:left-10 z-30 transition-all duration-700 ${
            isVisible ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-4"
          }`}
        >
          <div className="rounded-full px-2.5 md:px-4 py-1 md:py-1.5 bg-accent-600 shadow-lg shadow-accent-900/50">
            <span className="text-overline text-white text-[9px] md:text-[11px]">
              {car.badge}
            </span>
          </div>
        </div>
      )}

      {/* Brand watermark (desktop only) */}
      <div
        className={`hidden md:block absolute right-6 md:right-10 top-1/2 -translate-y-1/2 z-10 transition-all duration-1000 pointer-events-none ${
          isVisible ? "opacity-[0.07] translate-x-0" : "opacity-0 translate-x-10"
        }`}
      >
        <p className="font-display text-[15vw] md:text-[13vw] leading-none text-white whitespace-nowrap font-bold tracking-tighter overflow-hidden">
          {car.brand}
        </p>
      </div>

      {/* ═══════════════════════════════════════════════════ */}
      {/*  DESKTOP LAYOUT — Info izquierda + Panel derecha    */}
      {/* ═══════════════════════════════════════════════════ */}
      <div className="hidden md:flex relative z-20 h-full flex-col justify-center px-10 lg:px-20">
        <div className="max-w-7xl mx-auto w-full grid grid-cols-12 gap-8 items-center">
          {/* Left: Car info */}
          <div className="col-span-7 lg:col-span-6 min-w-0">
            <p
              className={`text-overline mb-4 transition-all duration-700 ${
                isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <span className="h-px w-6 bg-accent-600" />
                <span className="text-accent-500">{car.tagline}</span>
              </span>
            </p>

            <div
              className={`transition-all duration-700 delay-100 ${
                isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
              }`}
            >
              <h3 className="font-display text-white leading-[0.92] tracking-tighter">
                <span className="block text-3xl lg:text-4xl font-medium text-ink-200 tracking-[0.2em] uppercase">
                  {car.brand}
                </span>
                {/* clamp() fluid sizing: garantiza que incluso "SPORTBACK" (9 chars)
                    quepa dentro del col-span-6 en todos los viewports ≥768px.
                    5.5vw × container_fraction ≈ 46% de la pantalla disponible. */}
                <span
                  className="block font-extrabold mt-2 overflow-hidden"
                  style={{
                    fontSize: "clamp(2rem, 4.5vw, 4.5rem)",
                    overflowWrap: "anywhere",
                    hyphens: "auto",
                  }}
                >
                  {car.model}
                </span>
              </h3>
              {car.variant && (
                <p className="mt-4 text-silver-300 text-sm md:text-base font-medium tracking-[0.15em] uppercase break-words">
                  {car.variant}
                </p>
              )}
            </div>

            <p
              className={`mt-6 text-ink-300 text-base font-light leading-relaxed max-w-md break-words transition-all duration-700 delay-200 ${
                isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
              }`}
            >
              {truncate(car.description, 200)}
            </p>
          </div>

          {/* Right: Desktop glass spec panel */}
          <div className="col-span-5 lg:col-span-6 flex justify-end">
            <div
              className={`glass-panel rounded-2xl p-6 md:p-7 lg:p-8 w-full max-w-md transition-all duration-1000 delay-300 ${
                isVisible
                  ? "opacity-100 translate-y-0 scale-100"
                  : "opacity-0 translate-y-8 scale-95"
              }`}
            >
              <div className="border-b border-white/15 pb-5 mb-6">
                <p className="text-overline text-accent-500 mb-2">Precio</p>
                <p className="text-price text-price-panel text-white">
                  {car.price}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-5">
                <Spec label="Año" value={String(car.year)} />
                <Spec label="Kilometraje" value={`${car.km} km`} />
                <Spec label="Combustible" value={car.fuel} />
                <Spec label="Transmisión" value={car.transmission} />
                {car.power && <Spec label="Potencia" value={car.power} />}
                {car.drivetrain && <Spec label="Tracción" value={car.drivetrain} />}
                <Spec label="Carrocería" value={car.bodyType} />
              </div>

              <div className="mt-7 pt-6 border-t border-white/10 flex flex-col gap-3">
                <Link
                  href={`/vehiculo/${car.id}`}
                  onClick={rememberCatalogPosition}
                  className="btn-base btn-primary w-full"
                >
                  <EyeIcon />
                  <span>Ver vehículo</span>
                  <ArrowRightIcon />
                </Link>
                <a
                  href={marcoWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-base btn-silver w-full"
                >
                  <WhatsAppIcon />
                  <span>WhatsApp Marco</span>
                </a>
                <a
                  href={danielWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-base btn-silver w-full"
                >
                  <WhatsAppIcon />
                  <span>WhatsApp Daniel</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const next = document.getElementById(
                      index + 1 < total ? `showcase-next-${index}` : "contacto"
                    );
                    next?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="btn-ghost mx-auto"
                >
                  <span>
                    {index + 1 < total ? "Siguiente vehículo" : "Ir a contacto"}
                  </span>
                  <ArrowDownIcon />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════ */}
      {/*  MOBILE — Pill compacta abajo                        */}
      {/* ═══════════════════════════════════════════════════ */}
      <div
        className="md:hidden absolute inset-x-0 bottom-24 z-30 px-4 min-[480px]:bottom-4 min-[480px]:pr-24 transition-all duration-500 ease-out"
        style={{
          opacity: isVisible && !isExpanded ? 1 : 0,
          transform: isVisible && !isExpanded ? "translateY(0)" : "translateY(24px)",
          // IntersectionObserver puede actualizarse un frame después del scroll-snap.
          // No bloquear la ficha por un estado visual transitorio: las tarjetas no se
          // solapan y, fuera de pantalla, el botón no puede recibir un toque.
          pointerEvents: isExpanded ? "none" : "auto",
        }}
        inert={isExpanded}
      >
        <div className="glass-panel grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-2 gap-y-1 rounded-3xl py-2 pl-4 pr-2 min-[480px]:flex min-[480px]:rounded-full">
          {/* Left: text info — click to expand modal */}
          <button
            type="button"
            onClick={openExpanded}
            className="min-w-0 text-left cursor-pointer min-[480px]:flex-1"
            aria-label={`Ver detalles del ${car.brand} ${car.model}`}
          >
            <p className="text-[10px] font-medium text-ink-300 tracking-[0.2em] uppercase leading-none">
              {car.brand}
            </p>
            <p className="font-display text-base font-bold text-white tracking-tight wrap-anywhere leading-tight mt-0.5">
              {car.model}
            </p>
          </button>

          {/* Price */}
          <div className="col-start-1 row-start-2 flex items-baseline gap-1.5 min-[480px]:block min-[480px]:shrink-0 min-[480px]:text-right">
            <p className="text-[9px] font-medium text-accent-500 tracking-[0.2em] uppercase leading-none">
              Precio
            </p>
            <p className="text-price text-price-chip text-white leading-none min-[480px]:mt-0.5">
              {priceShort}
            </p>
          </div>

          {/* Ver ficha */}
          <Link
            href={`/vehiculo/${car.id}`}
            onClick={rememberCatalogPosition}
            className="col-start-2 row-span-2 row-start-1 shrink-0 w-11 h-11 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 active:scale-95 transition-all"
            aria-label={`Abrir ficha de ${car.brand} ${car.model}`}
          >
            <EyeIcon />
          </Link>

          {/* Expand modal */}
          <button
            type="button"
            ref={expandButtonRef}
            onClick={openExpanded}
            className="col-start-3 row-span-2 row-start-1 shrink-0 w-11 h-11 rounded-full flex items-center justify-center bg-gradient-to-br from-accent-500 to-accent-700 shadow-lg shadow-accent-900/50 hover:scale-105 active:scale-95 transition-transform"
            aria-label="Expandir detalles"
          >
            <svg
              className="w-5 h-5 text-white"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <path d="M5 15l7-7 7 7" />
            </svg>
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════ */}
      {/*  MOBILE — Modal expandido (full bottom sheet)        */}
      {/* ═══════════════════════════════════════════════════ */}
      {/* Backdrop */}
      <div
        className="md:hidden absolute inset-0 z-40 bg-ink-950/40 backdrop-blur-sm transition-opacity duration-300"
        style={{
          opacity: isExpanded ? 1 : 0,
          pointerEvents: isExpanded ? "auto" : "none",
        }}
        onClick={closeExpanded}
        aria-hidden="true"
      />
      {/* Modal sheet */}
      <div
        className="md:hidden absolute left-0 right-0 z-50 transition-[bottom,opacity] duration-500 ease-out"
        style={{
          bottom: isExpanded ? "0" : "-100%",
          opacity: isExpanded ? 1 : 0,
          pointerEvents: isExpanded ? "auto" : "none",
        }}
        role="dialog"
        aria-modal="true"
        aria-label={`Detalles del ${car.brand} ${car.model}`}
        inert={!isExpanded}
      >
        <div
          className="glass-panel rounded-t-3xl px-5 pt-2 pb-6 max-h-[88vh] overflow-y-auto overscroll-contain"
          style={{ WebkitOverflowScrolling: "touch", overscrollBehavior: "contain" }}
        >
          {/* Cierre explícito: el usuario puede volver a la misma slide sin
              depender de arrastrar el panel ni de descubrir el gesto. */}
          <div className="sticky top-0 z-10 -mx-5 mb-3 flex justify-center bg-[var(--color-ink-950)]/60 px-5 pb-2 pt-1 backdrop-blur-md">
            <button
              type="button"
              onClick={closeExpanded}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Cerrar detalles y volver al catálogo"
            >
              <span className="block h-1 w-10 rounded-full bg-white/45" aria-hidden="true" />
              <span>Cerrar</span>
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
          </div>

          {/* Tagline */}
          <p className="text-overline mb-3 mt-1">
            <span className="inline-flex items-center gap-2">
              <span className="h-px w-4 bg-accent-600" />
              <span className="text-accent-500 text-[10px]">{car.tagline}</span>
            </span>
          </p>

          {/* Brand + Model */}
          <div className="mb-5">
            <p className="font-display text-xs font-medium text-ink-300 tracking-[0.2em] uppercase">
              {car.brand}
            </p>
            <h3 className="font-display text-3xl font-extrabold text-white tracking-tighter wrap-anywhere leading-[0.95] mt-0.5">
              {car.model}
            </h3>
            {car.variant && (
              <p className="text-[11px] text-silver-300 font-medium tracking-[0.1em] uppercase mt-1.5">
                {car.variant}
              </p>
            )}
          </div>

          {/* Price (full format) */}
          <div className="border-b border-white/15 pb-5 mb-5">
            <p className="text-overline text-accent-500 mb-1.5">Precio</p>
            <p className="text-price text-price-modal text-white">
              {car.price}
            </p>
          </div>

          {/* Specs grid */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-4">
            <Spec label="Año" value={String(car.year)} />
            <Spec label="Kilometraje" value={`${car.km} km`} />
            <Spec label="Combustible" value={car.fuel} />
            <Spec label="Transmisión" value={car.transmission} />
            {car.power && <Spec label="Potencia" value={car.power} />}
            {car.drivetrain && <Spec label="Tracción" value={car.drivetrain} />}
            <Spec label="Carrocería" value={car.bodyType} />
          </div>

          {/* Description */}
          <p className="mt-5 text-ink-300 text-sm font-light leading-relaxed break-words">
            {truncate(car.description, 160)}
          </p>

          {/* CTAs */}
          <div className="flex flex-col gap-2.5 mt-6">
            <Link
              href={`/vehiculo/${car.id}`}
              onClick={rememberCatalogPosition}
              className="btn-base btn-primary w-full"
            >
              <EyeIcon />
              <span>Ver vehículo completo</span>
              <ArrowRightIcon />
            </Link>
            <a
              href={marcoWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-base btn-silver w-full"
            >
              <WhatsAppIcon />
              <span>WhatsApp Marco</span>
            </a>
            <a
              href={danielWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-base btn-silver w-full"
            >
              <WhatsAppIcon />
              <span>WhatsApp Daniel</span>
            </a>
          </div>
        </div>
      </div>

      <div id={`showcase-next-${index}`} className="absolute bottom-0 left-0 w-0 h-0" />
    </section>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-overline text-ink-400 mb-1">{label}</p>
      <p className="font-display text-sm md:text-lg text-white font-semibold tracking-tight">
        {value}
      </p>
    </div>
  );
}

