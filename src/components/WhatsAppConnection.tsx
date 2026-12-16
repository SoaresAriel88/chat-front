import { QRCodeCanvas } from 'qrcode.react';

type WhatsAppConnectionProps = {
  qrCode: string | null;

  status:
    | 'connected'
    | 'connecting'
    | 'disconnected';

  channelId: string | null;

  onConnectWhatsApp: () => void;

  onDisconnectWhatsApp: () => void;
};

export function WhatsAppConnection({
  qrCode,
  status,
  channelId,
  onConnectWhatsApp,
  onDisconnectWhatsApp,
}: WhatsAppConnectionProps) {
  const isConnected =
    status === 'connected';

  return (
    <div className="external-services">


      <div className="external-services-header">

        <div>
          <span className="eyebrow">
            Canais externos
          </span>

          <h1>
            WhatsApp
          </h1>

          <p>
            Conecte seu WhatsApp para receber
            e enviar mensagens pelo atendimento.
          </p>
        </div>

      </div>


      <div className="service-card">

        <div className="service-card-header">

          <div className="service-title">

            <div className="service-icon whatsapp-icon">
              W
            </div>

            <div>
              <h2>
                WhatsApp
              </h2>

              <p>
                Canal de atendimento externo
              </p>
            </div>

          </div>

          <div
            className={`service-status ${
              isConnected
                ? 'connected'
                : 'disconnected'
            }`}
          >
            <span className="service-status-dot" />

            {isConnected
              ? 'Conectado'
              : 'Aguardando conexão'}
          </div>

        </div>


        <div className="service-card-content">


          {status === 'connected' ? (

            <div className="whatsapp-connected">

              <div className="whatsapp-connected-icon">
                ✓
              </div>

              <h3>
                WhatsApp conectado
              </h3>

              <p>
                Seu WhatsApp está conectado
                e pronto para receber mensagens.
              </p>

              {channelId && (
                <span className="channel-id">
                  Canal conectado
                </span>
              )}


              <button
                type="button"
                className="service-button"
                onClick={
                  onDisconnectWhatsApp
                }
              >
                Desconectar WhatsApp
              </button>

            </div>

          ) : status === 'connecting' && qrCode ? (

            <div className="whatsapp-qr-container">

              <div className="whatsapp-qr">

                <QRCodeCanvas
                  value={qrCode}
                  size={320}
                  level="L"
                  includeMargin
                  bgColor="#ffffff"
                  fgColor="#000000"
                />

              </div>

              <div className="whatsapp-qr-info">

                <h3>
                  Conecte seu WhatsApp
                </h3>

                <p>
                  Abra o WhatsApp no celular,
                  entre{' '}
                  <strong>
                    Aparelhos conectados
                  </strong>{' '}
                  e escaneie este QR Code.
                </p>

                <div className="whatsapp-qr-warning">

                  <strong>
                    Atenção
                  </strong>

                  <span>
                    Este código pode expirar.
                    Caso não consiga conectar,
                    aguarde a geração de um novo
                    QR Code.
                  </span>

                </div>

              </div>

            </div>

          ) : (


            <div className="whatsapp-waiting">

              <div className="whatsapp-waiting-icon">
                •••
              </div>

              <h3>
                {status === 'connecting'
                  ? 'Preparando conexão'
                  : 'WhatsApp desconectado'}
              </h3>

              <p>
                {status === 'connecting'
                  ? 'Aguarde enquanto preparamos a conexão.'
                  : 'Conecte seu WhatsApp para começar a receber mensagens.'}
              </p>

              {status === 'disconnected' && (
                <button
                  type="button"
                  className="service-button"
                  onClick={
                    onConnectWhatsApp
                  }
                >
                  Conectar WhatsApp
                </button>
              )}

            </div>

          )}

        </div>

      </div>

    </div>
  );
}