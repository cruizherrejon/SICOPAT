import { useEffect, useRef, useState } from "react";
import { supabase } from "./lib/supabase";
import "./App.css";

type ResultadoEscaneo = {
  valido: boolean;
  mensaje: string;
  folio: string | null;
  num_control: number | null;
  destino: string | null;
  monto: number | null;
  turno: string | null;
  codigo_boleto: string | null;
  usado_en: string | null;
};

function App() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [qrToken, setQrToken] = useState("");
  const [resultado, setResultado] =
    useState<ResultadoEscaneo | null>(null);
  const [procesando, setProcesando] = useState(false);

  const mantenerFoco = () => {
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  };

  useEffect(() => {
    mantenerFoco();
  }, []);

  const procesarQR = async (valor: string) => {
    if (procesando) {
      return;
    }

    const tokenOriginal = valor.trim();

    if (!tokenOriginal) {
      return;
    }

    const token = tokenOriginal.replace(/'/g, "-");

    setProcesando(true);
    setResultado(null);
    setQrToken("");

    try {
      const { data, error } = await supabase.rpc(
        "validar_y_usar_qr",
        {
          p_qr_token: token,
        }
      );

      if (error) {
        setResultado({
          valido: false,
          mensaje: `Error Supabase: ${error.message}`,
          folio: null,
          num_control: null,
          destino: null,
          monto: null,
          turno: null,
          codigo_boleto: null,
          usado_en: null,
        });

        return;
      }

      if (!data || data.length === 0) {
        setResultado({
          valido: false,
          mensaje: "No se recibió respuesta del sistema.",
          folio: null,
          num_control: null,
          destino: null,
          monto: null,
          turno: null,
          codigo_boleto: null,
          usado_en: null,
        });

        return;
      }

      const resultadoSupabase =
        data[0] as ResultadoEscaneo;

      setResultado(resultadoSupabase);
    } catch (error) {
      console.error("Error inesperado:", error);

      setResultado({
        valido: false,
        mensaje: "Ocurrió un error inesperado.",
        folio: null,
        num_control: null,
        destino: null,
        monto: null,
        turno: null,
        codigo_boleto: null,
        usado_en: null,
      });
    } finally {
      setProcesando(false);
      mantenerFoco();
    }
  };

  const manejarCambio = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setQrToken(event.target.value);
  };

  const manejarEnter = (
    event: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (event.key !== "Enter") {
      return;
    }

    event.preventDefault();

    const valor = event.currentTarget.value.trim();

    if (!valor || procesando) {
      return;
    }

    procesarQR(valor);
  };

  const limpiarResultado = () => {
    setResultado(null);
    setQrToken("");
    mantenerFoco();
  };

  return (
    <div className="app">

      <div className="scanner-box">

        <h1>Escáner de Boletos</h1>

        <p className="universidad">
          Universidad Tecnológica de Matamoros
        </p>

        <div className="estado">
          {procesando
            ? "Validando boleto..."
            : "Esperando escaneo"}
        </div>

        <input
          ref={inputRef}
          type="text"
          value={qrToken}
          onChange={manejarCambio}
          onKeyDown={manejarEnter}
          autoFocus
          className="scanner-input"
          placeholder="Escanee el código QR"
          disabled={procesando}
        />

        <p className="ayuda">
          Coloque el código QR frente al escáner
        </p>

        {resultado && (
          <div
            className={
              resultado.valido
                ? "resultado valido"
                : "resultado invalido"
            }
          >
            <div className="icono">
              {resultado.valido ? "✓" : "✕"}
            </div>

            <h2>
              {resultado.valido
                ? "BOLETO VÁLIDO"
                : "BOLETO NO VÁLIDO"}
            </h2>

            <p className="mensaje">
              {resultado.mensaje}
            </p>

            {resultado.valido && (
              <div className="datos-boleto">

                <div>
                  <span>Folio</span>
                  <strong>
                    {resultado.folio ?? "N/D"}
                  </strong>
                </div>

                <div>
                  <span>Matrícula</span>
                  <strong>
                    {resultado.num_control ?? "N/D"}
                  </strong>
                </div>

                <div>
                  <span>Destino</span>
                  <strong>
                    {resultado.destino ?? "N/D"}
                  </strong>
                </div>

                <div>
                  <span>Monto</span>
                  <strong>
                    ${resultado.monto ?? "0"}
                  </strong>
                </div>

                <div>
                  <span>Turno</span>
                  <strong>
                    {resultado.turno ?? "N/D"}
                  </strong>
                </div>

                <div>
                  <span>Hora de uso</span>
                  <strong>
                    {resultado.usado_en
                      ? new Date(
                          resultado.usado_en
                        ).toLocaleTimeString(
                          "es-MX"
                        )
                      : "N/D"}
                  </strong>
                </div>

              </div>
            )}

            <button
              type="button"
              onClick={limpiarResultado}
            >
              Nuevo escaneo
            </button>
          </div>
        )}

      </div>

    </div>
  );
}

export default App;