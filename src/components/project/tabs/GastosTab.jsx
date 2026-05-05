import { useState } from "react";
import {
  CAT_C,
  CATS,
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
import { ComprobanteField, openComprobante } from "../../ui/ComprobanteField";
import "./GastosTab.css";

const EMPTY = {
  cat: "materiales",
  desc: "",
  monto: "",
  moneda: "MXN",
  fecha: today(),
  factura: "",
  comprobante: null,
};

export function GastosTab({ p, update, readOnly = false }) {
  const [f, setF] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editF, setEditF] = useState(null);

  const totalFmt = formatCurrencyTotals(sumByCurrency(p.gastos), { omitZero: false, omitNearZero: false });
  const bycat = Object.keys(CATS)
    .map((k) => ({ k, items: p.gastos.filter((g) => g.cat === k) }))
    .filter((c) => c.items.length);

  const montoNum = (display) => parseAmountInput(display);

  /* ── Add ── */
  const add = () => {
    const n = montoNum(f.monto);
    if (!f.desc || !Number.isFinite(n)) return;
    update({
      gastos: [...p.gastos, { id: uid(), ...f, monto: n, moneda: f.moneda || "MXN" }],
    });
    setF(EMPTY);
    setOpen(false);
  };

  /* ── Delete ── */
  const del = (id) => {
    if (editId === id) {
      setEditId(null);
      setEditF(null);
    }
    update({ gastos: p.gastos.filter((g) => g.id !== id) });
  };

  /* ── Edit ── */
  const startEdit = (g) => {
    setOpen(false);
    setEditId(g.id);
    setEditF({
      ...g,
      monto: normalizeAmountTyping(String(g.monto)),
      moneda: g.moneda || "MXN",
    });
  };

  const save = () => {
    const n = montoNum(editF.monto);
    if (!editF.desc || !Number.isFinite(n)) return;
    update({
      gastos: p.gastos.map((g) =>
        g.id === editId ? { ...editF, monto: n, moneda: editF.moneda || "MXN" } : g,
      ),
    });
    setEditId(null);
    setEditF(null);
  };

  const cancelEdit = () => {
    setEditId(null);
    setEditF(null);
  };

  /* ── Helpers ── */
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
    <div className="gastos-tab">
      <div className="gastos-tab__head">
        <span>
          Total: <strong>{totalFmt}</strong>
        </span>
        {!readOnly && !open && <Btn onClick={openAdd}>+ Agregar gasto</Btn>}
      </div>

      {!readOnly && open && (
        <div className="form-panel">
          <div className="form-panel__title">Nuevo gasto / factura</div>
          <div className="form-grid">
            <Sel label="Categoría" value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })}>
              {Object.entries(CATS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Sel>
            {amountRow(f, setF, "gasto-new")}
            <Inp
              className="field--wide"
              label="Descripción"
              placeholder="Cemento, varilla, jornales..."
              value={f.desc}
              onChange={(e) => setF({ ...f, desc: e.target.value })}
            />
            <Inp label="Fecha" type="date" value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} />
            <Inp
              label="No. Factura (opcional)"
              placeholder="FAC-XXX"
              value={f.factura}
              onChange={(e) => setF({ ...f, factura: e.target.value })}
            />
            <ComprobanteField
              className="field--wide"
              label="Comprobante / Factura"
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

      {bycat.map(({ k, items }) => (
        <section className="panel panel--overflow gastos-tab__category" key={k}>
          <div className="gastos-tab__category-head" style={{ background: `${CAT_C[k]}12`, color: CAT_C[k] }}>
            <span>{CATS[k]}</span>
            <strong>
              {formatCurrencyTotals(sumByCurrency(items), { omitZero: false, omitNearZero: false })}
            </strong>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Factura</th>
                <th>Descripción</th>
                <th>Monto</th>
                <th></th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((g) =>
                editId === g.id ? (
                  <tr key={g.id} className="gastos-tab__edit-row">
                    <td colSpan={6}>
                      <div className="gastos-tab__inline-form">
                        <div className="gastos-tab__inline-title">Editar gasto</div>
                        <div className="form-grid">
                          <Sel label="Categoría" value={editF.cat} onChange={(e) => setEditF({ ...editF, cat: e.target.value })}>
                            {Object.entries(CATS).map(([k2, l]) => (
                              <option key={k2} value={k2}>
                                {l}
                              </option>
                            ))}
                          </Sel>
                          {amountRow(editF, setEditF, `gasto-edit-${g.id}`)}
                          <Inp
                            className="field--wide"
                            label="Descripción"
                            value={editF.desc}
                            onChange={(e) => setEditF({ ...editF, desc: e.target.value })}
                          />
                          <Inp label="Fecha" type="date" value={editF.fecha} onChange={(e) => setEditF({ ...editF, fecha: e.target.value })} />
                          <Inp
                            label="No. Factura (opcional)"
                            value={editF.factura}
                            onChange={(e) => setEditF({ ...editF, factura: e.target.value })}
                          />
                          <ComprobanteField
                            className="field--wide"
                            label="Comprobante / Factura"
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
                  <tr key={g.id}>
                    <td className="muted">{fDate(g.fecha)}</td>
                    <td className="gastos-tab__invoice">{g.factura || "—"}</td>
                    <td>{g.desc}</td>
                    <td className="gastos-tab__amount">{formatMoney(g.monto, g.moneda)}</td>
                    <td>
                      {g.comprobante && (
                        <button
                          className="icon-button gastos-tab__comp-icon"
                          onClick={() => openComprobante(g.comprobante)}
                          title={g.comprobante.name}
                          type="button"
                        >
                          📎
                        </button>
                      )}
                    </td>
                    <td>
                      {!readOnly && (
                        <div className="gastos-tab__row-actions">
                          <button className="icon-button" onClick={() => startEdit(g)} title="Editar" type="button">
                            ✏️
                          </button>
                          <button className="icon-button icon-button--danger" onClick={() => del(g.id)} title="Eliminar" type="button">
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
      ))}

      {!p.gastos.length && !open && <div className="empty-state">Sin gastos registrados</div>}
    </div>
  );
}
