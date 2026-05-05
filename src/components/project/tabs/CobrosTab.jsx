import { useState } from "react";
import {
  CURRENCY_SELECT,
  fDate,
  formatCurrencyTotals,
  formatMoney,
  normalizeAmountTyping,
  parseAmountInput,
  sumByCurrency,
  today,
  uid,
} from "../../../constants";
import { Btn } from "../../ui/Btn";
import { Inp } from "../../ui/Inp";
import { Sel } from "../../ui/Sel";
import { StatCard } from "../../ui/StatCard";
import { ComprobanteField, openComprobante } from "../../ui/ComprobanteField";
import "./CobrosTab.css";

const EMPTY = { concepto: "", monto: "", moneda: "MXN", fecha: today(), cobrado: false, comprobante: null };

export function CobrosTab({ p, update, readOnly = false }) {
  const [f, setF] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editF, setEditF] = useState(null);

  const cobradoItems = p.cobros.filter((c) => c.cobrado);
  const pendienteItems = p.cobros.filter((c) => !c.cobrado);
  const cobradoFmt = formatCurrencyTotals(sumByCurrency(cobradoItems), { omitZero: false, omitNearZero: false });
  const pendienteFmt = formatCurrencyTotals(sumByCurrency(pendienteItems), { omitZero: false, omitNearZero: false });
  const totalFacturadoFmt = formatCurrencyTotals(sumByCurrency(p.cobros), { omitZero: false, omitNearZero: false });

  const montoNum = (display) => parseAmountInput(display);

  const add = () => {
    const n = montoNum(f.monto);
    if (!f.concepto || !Number.isFinite(n)) return;
    update({
      cobros: [...p.cobros, { id: uid(), ...f, monto: n, moneda: f.moneda || "MXN" }],
    });
    setF(EMPTY);
    setOpen(false);
  };

  const toggle = (id) =>
    update({ cobros: p.cobros.map((c) => (c.id === id ? { ...c, cobrado: !c.cobrado } : c)) });

  const del = (id) => {
    if (editId === id) {
      setEditId(null);
      setEditF(null);
    }
    update({ cobros: p.cobros.filter((c) => c.id !== id) });
  };

  const startEdit = (c) => {
    setOpen(false);
    setEditId(c.id);
    setEditF({
      ...c,
      monto: normalizeAmountTyping(String(c.monto)),
      moneda: c.moneda || "MXN",
    });
  };

  const save = () => {
    const n = montoNum(editF.monto);
    if (!editF.concepto || !Number.isFinite(n)) return;
    update({
      cobros: p.cobros.map((c) =>
        c.id === editId ? { ...editF, monto: n, moneda: editF.moneda || "MXN" } : c,
      ),
    });
    setEditId(null);
    setEditF(null);
  };

  const cancelEdit = () => {
    setEditId(null);
    setEditF(null);
  };

  const openAdd = () => {
    cancelEdit();
    setOpen(true);
  };

  const amountRow = (state, setState, idPrefix) => (
    <div className="amount-field-combo field--wide">
      <span className="field__label">Monto</span>
      <div className="amount-field-combo__row">
        <label className="field amount-field-combo__currency" htmlFor={`${idPrefix}-moneda`}>
          <span className="field__label">Moneda</span>
          <select
            id={`${idPrefix}-moneda`}
            className="field__control select-control"
            value={state.moneda || "MXN"}
            onChange={(e) => setState({ ...state, moneda: e.target.value })}
          >
            {CURRENCY_SELECT.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field amount-field-combo__amount" htmlFor={`${idPrefix}-monto`}>
          <span className="field__label">Cantidad</span>
          <input
            id={`${idPrefix}-monto`}
            className="field__control"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            value={state.monto}
            onChange={(e) => setState({ ...state, monto: normalizeAmountTyping(e.target.value) })}
          />
        </label>
      </div>
    </div>
  );

  return (
    <div className="cobros-tab">
      <div className="cobros-tab__stats">
        <StatCard label="Total facturado" value={totalFacturadoFmt} />
        <StatCard label="Cobrado" value={cobradoFmt} color="#15803D" />
        <StatCard label="Por cobrar" value={pendienteFmt} color="#D97706" />
      </div>

      <div className="cobros-tab__actions">
        {!readOnly && !open && <Btn onClick={openAdd}>+ Agregar factura / cobro</Btn>}
      </div>

      {!readOnly && open && (
        <div className="form-panel">
          <div className="form-panel__title">Nueva factura / cobro</div>
          <div className="form-grid">
            <Inp
              label="Concepto"
              placeholder="Anticipo 30%, Estimación 2..."
              value={f.concepto}
              onChange={(e) => setF({ ...f, concepto: e.target.value })}
            />
            {amountRow(f, setF, "cobro-new")}
            <Inp label="Fecha" type="date" value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} />
            <Sel label="Estado" value={String(f.cobrado)} onChange={(e) => setF({ ...f, cobrado: e.target.value === "true" })}>
              <option value="false">⏳ Pendiente</option>
              <option value="true">✓ Cobrado</option>
            </Sel>
            <ComprobanteField
              className="field--wide"
              label="Comprobante de pago"
              value={f.comprobante}
              onChange={(v) => setF({ ...f, comprobante: v })}
            />
          </div>
          <div className="form-actions">
            <Btn onClick={add}>Guardar</Btn>
            <Btn
              variant="ghost"
              onClick={() => {
                setF(EMPTY);
                setOpen(false);
              }}
            >
              Cancelar
            </Btn>
          </div>
        </div>
      )}

      {p.cobros.length > 0 && (
        <section className="panel panel--overflow">
          <table className="data-table">
            <thead>
              <tr>
                <th>Concepto</th>
                <th>Fecha</th>
                <th>Monto</th>
                <th>Estado</th>
                <th></th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {p.cobros.map((c) =>
                editId === c.id ? (
                  <tr key={c.id} className="cobros-tab__edit-row">
                    <td colSpan={6}>
                      <div className="cobros-tab__inline-form">
                        <div className="cobros-tab__inline-title">Editar cobro</div>
                        <div className="form-grid">
                          <Inp
                            label="Concepto"
                            value={editF.concepto}
                            onChange={(e) => setEditF({ ...editF, concepto: e.target.value })}
                          />
                          {amountRow(editF, setEditF, `cobro-edit-${c.id}`)}
                          <Inp label="Fecha" type="date" value={editF.fecha} onChange={(e) => setEditF({ ...editF, fecha: e.target.value })} />
                          <Sel label="Estado" value={String(editF.cobrado)} onChange={(e) => setEditF({ ...editF, cobrado: e.target.value === "true" })}>
                            <option value="false">⏳ Pendiente</option>
                            <option value="true">✓ Cobrado</option>
                          </Sel>
                          <ComprobanteField
                            className="field--wide"
                            label="Comprobante de pago"
                            value={editF.comprobante}
                            onChange={(v) => setEditF({ ...editF, comprobante: v })}
                          />
                        </div>
                        <div className="form-actions">
                          <Btn onClick={save}>Guardar cambios</Btn>
                          <Btn variant="ghost" onClick={cancelEdit}>
                            Cancelar
                          </Btn>
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={c.id}>
                    <td>{c.concepto}</td>
                    <td className="muted">{fDate(c.fecha)}</td>
                    <td className="cobros-tab__amount">{formatMoney(c.monto, c.moneda)}</td>
                    <td>
                      <button
                        className={`cobros-tab__status ${c.cobrado ? "is-paid" : "is-pending"}`}
                        disabled={readOnly}
                        onClick={readOnly ? undefined : () => toggle(c.id)}
                        type="button"
                      >
                        {c.cobrado ? "✓ Cobrado" : "⏳ Pendiente"}
                      </button>
                    </td>
                    <td>
                      {c.comprobante && (
                        <button
                          className="icon-button cobros-tab__comp-icon"
                          onClick={() => openComprobante(c.comprobante)}
                          title={c.comprobante.name}
                          type="button"
                        >
                          📎
                        </button>
                      )}
                    </td>
                    <td>
                      {!readOnly && (
                        <div className="cobros-tab__row-actions">
                          <button className="icon-button" onClick={() => startEdit(c)} title="Editar" type="button">
                            ✏️
                          </button>
                          <button className="icon-button icon-button--danger" onClick={() => del(c.id)} title="Eliminar" type="button">
                            ✕
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </section>
      )}

      {!p.cobros.length && !open && <div className="empty-state">Sin facturas registradas</div>}
    </div>
  );
}
