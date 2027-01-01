const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)

// What to do when the browser blocks the location
export default function GeoHelp({ error, onRetry, onClose }) {
  return (
    <div className="geo-help-overlay" onClick={onClose}>
      <div className="geo-help-modal" onClick={(e) => e.stopPropagation()}>
        <h3>Localização indisponível</h3>
        <p>{error}</p>
        {isIOS ? (
          <ol>
            <li>Abra <strong>Definições</strong> no seu dispositivo</li>
            <li>Vá a <strong>Privacidade e Segurança → Serviços de localização</strong></li>
            <li>Verifique que está <strong>ativado</strong></li>
            <li>Toque em <strong>Safari</strong> (ou o seu browser) e selecione <strong>Ao usar a app</strong></li>
            <li>Volte ao site e toque no <strong>"aA"</strong> na barra de endereço → <strong>Definições do site</strong> → ative <strong>Localização</strong></li>
          </ol>
        ) : (
          <ol>
            <li>Toque no <strong>cadeado/ícone</strong> na barra de endereço</li>
            <li>Selecione <strong>Permissões</strong> ou <strong>Definições do site</strong></li>
            <li>Ative a <strong>Localização</strong></li>
            <li>Se não funcionar, vá a <strong>Definições → Localização</strong> e verifique que está ativada</li>
          </ol>
        )}
        <div className="geo-help-actions">
          <button onClick={onRetry}>Tentar novamente</button>
          <button onClick={onClose} className="geo-help-dismiss">Fechar</button>
        </div>
      </div>
    </div>
  )
}
