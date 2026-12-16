import { useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { WhatsAppConnection } from './WhatsAppConnection';

type ExternalServicesProps = {
  whatsappQr: string | null;

  whatsappStatus:
    | 'connected'
    | 'connecting'
    | 'disconnected';

  whatsappChannelId: string | null;

  onConnectWhatsApp: () => void;

  onDisconnectWhatsApp: () => void;

  onSetupWhatsApp: (data: { name: string }) => Promise<void>;

  telegramChannelId: string | null;

  telegramStatus: 'connected' | 'connecting' | 'disconnected';

  telegramQr: string | null;

  onSetupTelegram: (data: {
    name: string;
  }) => Promise<void>;

  onConnectTelegram: () => Promise<void>;

  onDisconnectTelegram: () => Promise<void>;

  selectedExternalChannel: 'whatsapp' | 'telegram';

  onSelectExternalChannel: (
    channel: 'whatsapp' | 'telegram',
  ) => void;

  whatsappUnreadCount: number;

  telegramUnreadCount: number;
};

export function ExternalServices({
  whatsappQr,
  whatsappStatus,
  whatsappChannelId,
  onConnectWhatsApp,
  onDisconnectWhatsApp,
  onSetupWhatsApp,
  telegramChannelId,
  telegramStatus,
  telegramQr,
  onSetupTelegram,
  onConnectTelegram,
  onDisconnectTelegram,
  selectedExternalChannel,
  onSelectExternalChannel,
  whatsappUnreadCount,
  telegramUnreadCount,
}: ExternalServicesProps) {
  const [telegramName, setTelegramName] = useState('Telegram');
  const [telegramError, setTelegramError] = useState<string | null>(null);
  const [isSubmittingTelegram, setIsSubmittingTelegram] = useState(false);

  const [whatsappName, setWhatsappName] = useState('WhatsApp');
  const [whatsappError, setWhatsappError] = useState<string | null>(null);
  const [isSubmittingWhatsApp, setIsSubmittingWhatsApp] = useState(false);
  return (
    <div className="external-services">

      <div className="external-services-header">

        <div>
          <span className="eyebrow">
            Canais externos
          </span>

          <h1>
            Serviços
          </h1>

          <p>
            Conecte os canais que serão
            utilizados no atendimento.
          </p>
        </div>

      </div>

      <div className="external-service-selection">

          <div className="external-service-selection-header">

            <h2>
              Escolha um canal
            </h2>

            <p>
              Selecione um serviço para
              começar a configuração.
            </p>

          </div>

          <div className="external-service-grid">

            <div
              className={`external-service-card ${
                selectedExternalChannel === 'whatsapp' ? 'selected' : ''
              }`}
              onClick={() => onSelectExternalChannel('whatsapp')}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  onSelectExternalChannel('whatsapp');
                }
              }}
            >

              <div className="external-service-card-icon whatsapp-icon">
                W
              </div>

              <div className="external-service-card-content">

                <h3>
                  WhatsApp
                </h3>

                <p>
                  Receba e envie mensagens
                  pelo WhatsApp.
                </p>

              </div>

              <div className="external-service-card-status connected">
                Disponível
                {whatsappUnreadCount > 0 && (
                  <span className="channel-unread-badge">
                    {whatsappUnreadCount}
                  </span>
                )}
              </div>

            </div>

            <div className="external-service-card disabled">

              <div className="external-service-card-icon instagram-icon">
                I
              </div>

              <div className="external-service-card-content">

                <h3>
                  Instagram
                </h3>

                <p>
                  Atenda seus clientes
                  pelo Instagram.
                </p>

              </div>

            </div>

            <div
              className={`external-service-card ${
                selectedExternalChannel === 'telegram' ? 'selected' : ''
              }`}
              onClick={() => onSelectExternalChannel('telegram')}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  onSelectExternalChannel('telegram');
                }
              }}
            >

              <div className="external-service-card-icon telegram-icon">
                T
              </div>

              <div className="external-service-card-content">

                <h3>
                  Telegram
                </h3>

                <p>
                  Conecte seu atendimento
                  ao Telegram.
                </p>

              </div>

              <div className={`external-service-card-status ${telegramStatus}`}>
                {telegramStatus === 'connected'
                  ? 'Conectado'
                  : telegramStatus === 'connecting'
                    ? 'Aguardando QR'
                    : 'Configurar'}
                {telegramUnreadCount > 0 && (
                  <span className="channel-unread-badge">
                    {telegramUnreadCount}
                  </span>
                )}
              </div>

            </div>

          </div>

      </div>

      <div className="external-service-connection">

        {selectedExternalChannel === 'telegram' && !telegramChannelId && (
          <form
            className="service-card"
            onSubmit={async (event) => {
              event.preventDefault();
              setTelegramError(null);
              setIsSubmittingTelegram(true);

              try {
                await onSetupTelegram({
                  name: telegramName,
                });
              } catch (error) {
                setTelegramError(
                  error instanceof Error
                    ? error.message
                    : 'Não foi possível configurar o Telegram.',
                );
              } finally {
                setIsSubmittingTelegram(false);
              }
            }}
          >
            <div className="service-card-header">
              <div className="service-title">
                <div className="service-icon telegram-icon">T</div>
                <div>
                  <h2>Configurar Telegram</h2>
                  <p>Conecte sua conta pessoal do Telegram.</p>
                </div>
              </div>
            </div>

            <div className="service-card-content">
              <label>
                Nome do canal
                <input value={telegramName} onChange={(event) => setTelegramName(event.target.value)} required />
              </label>
              <p>As credenciais MTProto devem estar configuradas no backend.</p>
              {telegramError && <p role="alert">{telegramError}</p>}
              <button type="submit" className="service-button" disabled={isSubmittingTelegram}>
                {isSubmittingTelegram ? 'Conectando...' : 'Conectar Telegram'}
              </button>
            </div>
          </form>
        )}

        {selectedExternalChannel === 'telegram' && telegramChannelId && telegramStatus === 'disconnected' && (
          <div className="service-card">
            <div className="service-card-content telegram-connected-state">
              <div className="whatsapp-connected-icon">...</div>
              <h3>Telegram desconectado</h3>
              <p>Conecte sua conta do Telegram para começar a receber mensagens.</p>
              <button type="button" className="service-button" onClick={() => void onConnectTelegram()}>
                Conectar Telegram
              </button>
            </div>
          </div>
        )}

        {selectedExternalChannel === 'telegram' &&
          telegramChannelId &&
          telegramStatus === 'connecting' &&
          !telegramQr && (
            <div className="service-card">
              <div className="whatsapp-connected">
                <div className="whatsapp-connected-icon">...</div>
                <h3>Preparando conexão Telegram</h3>
                <p>O QR Code ainda está sendo gerado.</p>
                <button
                  type="button"
                  className="service-button"
                  onClick={() => void onConnectTelegram()}
                >
                  Gerar QR novamente
                </button>
              </div>
            </div>
          )}

        {selectedExternalChannel === 'telegram' && telegramQr && telegramStatus === 'connecting' && (
          <div className="service-card">
            <div className="whatsapp-qr-container">
              <div className="whatsapp-qr">
                <QRCodeCanvas value={telegramQr} size={240} />
              </div>
              <div className="whatsapp-qr-info">
                <h3>Escaneie o QR Code no Telegram</h3>
                <p>Abra o Telegram no celular e confirme o acesso à sua conta.</p>
              </div>
            </div>
          </div>
        )}

        {selectedExternalChannel === 'telegram' && telegramStatus === 'connected' && (
          <div className="service-card">
            <div className="whatsapp-connected">
              <div className="whatsapp-connected-icon">✓</div>
              <h3>Telegram conectado</h3>
              <p>Sua conta do Telegram está conectada e pronta para receber mensagens.</p>
              <button type="button" className="service-button" onClick={() => void onDisconnectTelegram()}>
                Desconectar Telegram
              </button>
            </div>
          </div>
        )}

        {selectedExternalChannel === 'whatsapp' && !whatsappChannelId && (
          <form
            className="service-card"
            onSubmit={async (event) => {
              event.preventDefault();
              setWhatsappError(null);
              setIsSubmittingWhatsApp(true);

              try {
                await onSetupWhatsApp({
                  name: whatsappName,
                });
              } catch (error) {
                setWhatsappError(
                  error instanceof Error
                    ? error.message
                    : 'Não foi possível configurar o WhatsApp.',
                );
              } finally {
                setIsSubmittingWhatsApp(false);
              }
            }}
          >
            <div className="service-card-header">
              <div className="service-title">
                <div className="service-icon whatsapp-icon">W</div>
                <div>
                  <h2>Configurar WhatsApp</h2>
                  <p>Conecte seu número do WhatsApp.</p>
                </div>
              </div>
            </div>

            <div className="service-card-content">
              <label>
                Nome do canal
                <input
                  value={whatsappName}
                  onChange={(event) => setWhatsappName(event.target.value)}
                  required
                />
              </label>
              {whatsappError && <p role="alert">{whatsappError}</p>}
              <button
                type="submit"
                className="service-button"
                disabled={isSubmittingWhatsApp}
              >
                {isSubmittingWhatsApp ? 'Conectando...' : 'Conectar WhatsApp'}
              </button>
            </div>
          </form>
        )}

        {selectedExternalChannel === 'whatsapp' && whatsappChannelId && (
          <WhatsAppConnection
            qrCode={whatsappQr}
            status={whatsappStatus}
            channelId={whatsappChannelId}
            onConnectWhatsApp={
              onConnectWhatsApp
            }
            onDisconnectWhatsApp={
              onDisconnectWhatsApp
            }
          />
        )}

      </div>

    </div>
  );
}