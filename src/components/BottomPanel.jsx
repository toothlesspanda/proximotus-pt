import { useState } from "react"
import StationView from "./StationView"
import StationTimelines from "./StationTimelines"
import LineView from "./line/LineView"

const THEME_ICONS = { dark: "☽", light: "☀" }

function track(event) {
  window.goatcounter?.count({ path: event, title: event, event: true })
}

export default function BottomPanel({ global, lineFocus, onStationChange, view, theme, onCycleTheme, data, lineStatus, loading, onRefresh, selected }) {
  const [showAbout, setShowAbout] = useState(false)

  return (
    <div className={`info-panel${global ? "" : " info-panel--full"}`}>
      {view === "station" && (
        <div className="info-panel-body">
          <StationView data={data} selected={selected} />
        </div>
      )}

      {view === "times" && (
        <div className="info-panel-body">
          <StationTimelines data={data} lineStatus={lineStatus} loading={loading} expanded selected={selected} />
        </div>
      )}

      {view === "map" && !global && (
        <div className="info-panel-body">
          <LineView data={data} focus={lineFocus} selected={selected} onStationChange={onStationChange} />
        </div>
      )}

      <div className="info-panel-header">
        <div className="info-panel-title">
          <button className={`logo-btn${showAbout ? " about-btn--active" : ""}`} onClick={() => { track('about'); setShowAbout(a => !a) }} title="Sobre">
            <img src="/logo.svg" alt="Proximotus" width="28" height="28" />
          </button>
          <button className="refresh-btn" onClick={onRefresh} title="Atualizar"><span className={loading ? "refresh-icon refresh-icon--loading" : "refresh-icon"}>&#8635;</span></button><span className="refresh-hint">atualiza a cada 15s</span>
        </div>
        <div className="info-panel-right">
          <button className="about-btn" onClick={onCycleTheme} title={`Tema: ${theme}`}>{THEME_ICONS[theme]}</button>
        </div>
      </div>

      {showAbout && (
        <div className="about-panel">
          <div className="about-brand">
            <img src="/logo.svg" alt="" width="40" height="40" />
            <span className="about-brand-name">Proximotus</span>
          </div>
          <p>Mapa interativo em tempo real do Metro de Lisboa.</p>
          <p>Projeto open source — mostra a posição estimada dos comboios e tempos de espera em cada estação, utilizando dados da API pública do Metropolitano de Lisboa.</p>
          <div className="about-links">
            <a href="https://api.metrolisboa.pt" target="_blank" rel="noopener noreferrer">API Metro de Lisboa</a>
            <a href="https://github.com/toothlesspanda/proximotus-pt" target="_blank" rel="noopener noreferrer">GitHub</a>
            <a href="mailto:inesmatos.dev@proton.me?subject=Feedback Proximotus" onClick={() => track('feedback')}>Feedback</a>
          </div>
          <p className="about-disclaimer">Este projeto não é afiliado ao Metropolitano de Lisboa. Os dados são fornecidos pela API pública e podem não refletir a situação exata em tempo real.</p>
        </div>
      )}

    </div>
  )
}
