import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";

import { supabase } from "../lib/supabase";

type QRScreenProps = {
  onInicio?: () => void;
  onConfiguracion?: () => void;
};

type Boleto = {
  id: number;
  num_control: number;
  destino: string;
  monto: number;
  fecha: string;
  turno: string;
  estatus: string;
  codigo_boleto: string;
  qr_token: string | null;
  qr_expira_en: string | null;
  boleto_expira_en: string | null;
  usado: boolean;
  usado_en: string | null;
  folio: string | null;
};

export default function QRScreen({
  onInicio,
  onConfiguracion,
}: QRScreenProps) {
  const [boleto, setBoleto] = useState<Boleto | null>(null);
  const [cargando, setCargando] = useState(true);
  const [regenerando, setRegenerando] = useState(false);
  const [segundosRestantes, setSegundosRestantes] = useState(0);

  /*
   * =====================================================
   * CONVERTIR FECHAS DE SUPABASE
   * =====================================================
   */
  function convertirFecha(fecha: string | null): number {
    if (!fecha) {
      return NaN;
    }

    let fechaNormalizada = String(fecha).trim();

    if (fechaNormalizada.includes(" ")) {
      fechaNormalizada = fechaNormalizada.replace(" ", "T");
    }

    if (/\+00$/.test(fechaNormalizada)) {
      fechaNormalizada = fechaNormalizada.replace(
        /\+00$/,
        "Z"
      );
    }

    if (/\+00:00$/.test(fechaNormalizada)) {
      fechaNormalizada = fechaNormalizada.replace(
        /\+00:00$/,
        "Z"
      );
    }

    const tiempo = new Date(
      fechaNormalizada
    ).getTime();

    return tiempo;
  }

  /*
   * =====================================================
   * CARGAR BOLETO ACTIVO
   * =====================================================
   */
  const cargarBoleto = useCallback(async () => {
    try {
      const {
        data: { user },
        error: errorUsuario,
      } = await supabase.auth.getUser();

      if (errorUsuario || !user) {
        console.log(
          "ERROR USUARIO:",
          errorUsuario
        );

        setBoleto(null);
        return;
      }

      const {
        data: registro,
        error: errorRegistro,
      } = await supabase
        .from("tabla_registro_estudiantes")
        .select("num_control")
        .eq("correo_id", user.id)
        .maybeSingle();

      if (errorRegistro || !registro) {
        console.log(
          "ERROR OBTENIENDO REGISTRO:",
          errorRegistro
        );

        setBoleto(null);
        return;
      }

      const {
        data: ultimoBoleto,
        error: errorBoleto,
      } = await supabase
        .from("tabla_transacciones")
        .select(
          `
          id,
          num_control,
          destino,
          monto,
          fecha,
          turno,
          estatus,
          codigo_boleto,
          folio,
          qr_token,
          qr_expira_en,
          boleto_expira_en,
          usado,
          usado_en
          `
        )
        .eq(
          "num_control",
          registro.num_control
        )
        .eq("estatus", "activo")
        .eq("usado", false)
        .order("fecha", {
          ascending: false,
        })
        .limit(1)
        .maybeSingle();

      if (errorBoleto) {
        console.log(
          "ERROR CARGANDO BOLETO:",
          errorBoleto
        );

        setBoleto(null);
        return;
      }

      if (!ultimoBoleto) {
        setBoleto(null);
        return;
      }

      console.log(
        "================================"
      );
      console.log(
        "BOLETO CARGADO / ACTUALIZADO"
      );
      console.log(
        "ID:",
        ultimoBoleto.id
      );
      console.log(
        "FECHA:",
        ultimoBoleto.fecha
      );
      console.log(
        "QR EXPIRA:",
        ultimoBoleto.qr_expira_en
      );
      console.log(
        "BOLETO EXPIRA:",
        ultimoBoleto.boleto_expira_en
      );
      console.log(
        "AHORA:",
        new Date().toISOString()
      );
      console.log(
        "================================"
      );

      setBoleto(
        ultimoBoleto as Boleto
      );
    } catch (error) {
      console.log(
        "ERROR CARGANDO QR:",
        error
      );

      setBoleto(null);
    }
  }, []);

  /*
   * =====================================================
   * CARGA INICIAL
   * =====================================================
   */
  useEffect(() => {
    setCargando(true);

    cargarBoleto().finally(() => {
      setCargando(false);
    });
  }, [cargarBoleto]);

  /*
   * =====================================================
   * ACTUALIZAR BOLETO AUTOMÁTICAMENTE
   * =====================================================
   */
  useEffect(() => {
    const intervalo = setInterval(() => {
      if (!regenerando) {
        cargarBoleto();
      }
    }, 3000);

    return () => {
      clearInterval(intervalo);
    };
  }, [
    cargarBoleto,
    regenerando,
  ]);

  /*
   * =====================================================
   * GENERAR NUEVO QR
   * =====================================================
   */
  const generarNuevoQR = useCallback(
    async (
      mostrarMensaje: boolean = true
    ) => {
      if (!boleto) {
        return;
      }

      if (regenerando) {
        return;
      }

      /*
       * El boleto no puede estar usado.
       */
      if (boleto.usado) {
        if (mostrarMensaje) {
          Alert.alert(
            "Boleto utilizado",
            "Este boleto ya fue utilizado y no puede generar otro QR."
          );
        }

        return;
      }

      /*
       * Debe tener fecha de expiración.
       */
      if (!boleto.boleto_expira_en) {
        if (mostrarMensaje) {
          Alert.alert(
            "Boleto inválido",
            "Este boleto no tiene una fecha de expiración."
          );
        }

        return;
      }

      const ahora = Date.now();

      const expiracionBoleto =
        convertirFecha(
          boleto.boleto_expira_en
        );

      /*
       * Fecha inválida.
       */
      if (
        Number.isNaN(
          expiracionBoleto
        )
      ) {
        console.log(
          "ERROR FECHA BOLETO:",
          boleto.boleto_expira_en
        );

        if (mostrarMensaje) {
          Alert.alert(
            "Error",
            "No se pudo interpretar la fecha de expiración del boleto."
          );
        }

        return;
      }

      /*
       * El boleto completo todavía debe estar vigente.
       */
      if (
        ahora >=
        expiracionBoleto
      ) {
        if (mostrarMensaje) {
          Alert.alert(
            "Boleto expirado",
            "El tiempo de uso de este boleto ya terminó."
          );
        }

        await cargarBoleto();

        return;
      }

      /*
       * Si existe un QR y todavía no expira,
       * no generar otro.
       */
      if (boleto.qr_expira_en) {
        const expiracionQR =
          convertirFecha(
            boleto.qr_expira_en
          );

        if (
          !Number.isNaN(expiracionQR) &&
          ahora < expiracionQR
        ) {
          if (mostrarMensaje) {
            Alert.alert(
              "QR todavía válido",
              "Debes esperar a que el QR actual expire antes de generar uno nuevo."
            );
          }

          return;
        }
      }

      try {
        setRegenerando(true);

        /*
         * =================================================
         * GENERAR TOKEN DESDE SUPABASE
         * =================================================
         *
         * Ya NO generamos el QR desde el teléfono.
         *
         * Supabase genera:
         *
         * qr_token
         * qr_expira_en
         *
         * usando el codigo_boleto permanente.
         */
        const {
          data: resultadoQR,
          error: errorQR,
        } = await supabase.rpc(
          "generar_qr_token",
          {
            p_codigo_boleto:
              boleto.codigo_boleto,
          }
        );

        if (errorQR) {
          console.log(
            "================================"
          );
          console.log(
            "ERROR GENERANDO QR EN SUPABASE"
          );
          console.log(
            "CODE:",
            errorQR.code
          );
          console.log(
            "MESSAGE:",
            errorQR.message
          );
          console.log(
            "DETAILS:",
            errorQR.details
          );
          console.log(
            "HINT:",
            errorQR.hint
          );
          console.log(
            "================================"
          );

          if (mostrarMensaje) {
            Alert.alert(
              "No se pudo generar el QR",
              errorQR.message
            );
          }

          return;
        }

        /*
         * Supabase devuelve una fila con:
         *
         * qr_token
         * qr_expira_en
         */
        if (
          !resultadoQR ||
          resultadoQR.length === 0
        ) {
          console.log(
            "SUPABASE NO DEVOLVIÓ TOKEN."
          );

          if (mostrarMensaje) {
            Alert.alert(
              "Error",
              "Supabase no devolvió un nuevo código QR."
            );
          }

          return;
        }

        const nuevoQrToken =
          resultadoQR[0].qr_token;

        const nuevaExpiracionQR =
          resultadoQR[0].qr_expira_en;

        if (!nuevoQrToken) {
          if (mostrarMensaje) {
            Alert.alert(
              "Error",
              "No se recibió el token del QR."
            );
          }

          return;
        }

        /*
         * =================================================
         * ACTUALIZAR PANTALLA CON EL RESULTADO
         * =================================================
         *
         * IMPORTANTE:
         *
         * La función de Supabase YA actualizó:
         *
         * qr_token
         * qr_expira_en
         *
         * Por eso NO hacemos otro UPDATE aquí.
         */
        const boletoActualizado: Boleto = {
          ...boleto,
          qr_token:
            nuevoQrToken,
          qr_expira_en:
            nuevaExpiracionQR,
        };

        setBoleto(
          boletoActualizado
        );

        console.log(
          "================================"
        );
        console.log(
          "QR GENERADO CORRECTAMENTE"
        );
        console.log(
          "ID BOLETO:",
          boleto.id
        );
        console.log(
          "NUEVA EXPIRACION:",
          nuevaExpiracionQR
        );
        console.log(
          "================================"
        );

        if (mostrarMensaje) {
          Alert.alert(
            "QR generado",
            "Se generó un nuevo código QR para tu boleto."
          );
        }
      } catch (error) {
        console.log(
          "ERROR GENERAL REGENERANDO QR:",
          error
        );

        if (mostrarMensaje) {
          Alert.alert(
            "Error",
            "Ocurrió un problema al generar el nuevo QR."
          );
        }
      } finally {
        setRegenerando(false);
      }
    },
    [
      boleto,
      regenerando,
      cargarBoleto,
    ]
  );

  /*
   * =====================================================
   * GENERACIÓN AUTOMÁTICA
   * =====================================================
   */
  useEffect(() => {
    if (!boleto) {
      return;
    }

    if (boleto.usado) {
      return;
    }

    if (regenerando) {
      return;
    }

    if (!boleto.boleto_expira_en) {
      return;
    }

    const ahora = Date.now();

    const expiracionBoleto =
      convertirFecha(
        boleto.boleto_expira_en
      );

    if (
      Number.isNaN(
        expiracionBoleto
      )
    ) {
      return;
    }

    /*
     * Si el boleto completo ya expiró,
     * no generar QR.
     */
    if (
      ahora >=
      expiracionBoleto
    ) {
      return;
    }

    /*
     * Caso 1:
     * No existe token.
     */
    if (!boleto.qr_token) {
      generarNuevoQR(false);
      return;
    }

    /*
     * Caso 2:
     * Existe token pero ya expiró.
     */
    if (boleto.qr_expira_en) {
      const expiracionQR =
        convertirFecha(
          boleto.qr_expira_en
        );

      if (
        !Number.isNaN(expiracionQR) &&
        ahora >= expiracionQR
      ) {
        generarNuevoQR(false);
      }
    }
  }, [
    boleto,
    regenerando,
    generarNuevoQR,
  ]);

  /*
   * =====================================================
   * CONTADOR DEL QR
   * =====================================================
   */
  useEffect(() => {
    if (!boleto?.qr_expira_en) {
      setSegundosRestantes(0);
      return;
    }

    const actualizarContador = () => {
      const ahora = Date.now();

      const expiracion =
        convertirFecha(
          boleto.qr_expira_en
        );

      if (
        Number.isNaN(expiracion)
      ) {
        setSegundosRestantes(0);
        return;
      }

      const diferencia =
        Math.max(
          0,
          Math.ceil(
            (expiracion -
              ahora) /
              1000
          )
        );

      setSegundosRestantes(
        diferencia
      );
    };

    actualizarContador();

    const intervalo =
      setInterval(
        actualizarContador,
        1000
      );

    return () => {
      clearInterval(
        intervalo
      );
    };
  }, [
    boleto?.qr_expira_en,
  ]);

  /*
   * =====================================================
   * FORMATEAR TIEMPO
   * =====================================================
   */
  function formatearTiempo(
    segundos: number
  ) {
    const minutos =
      Math.floor(
        segundos / 60
      );

    const segundosFinales =
      segundos % 60;

    return `${String(
      minutos
    ).padStart(
      2,
      "0"
    )}:${String(
      segundosFinales
    ).padStart(
      2,
      "0"
    )}`;
  }

  /*
   * =====================================================
   * FORMATEAR FECHA
   * =====================================================
   */
  function formatearFecha(
    fecha: string
  ) {
    const date =
      new Date(fecha);

    return date.toLocaleDateString(
      "es-MX",
      {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }
    );
  }

  /*
   * =====================================================
   * FORMATEAR HORA
   * =====================================================
   */
  function formatearHora(
    fecha: string
  ) {
    const date =
      new Date(fecha);

    return date.toLocaleTimeString(
      "es-MX",
      {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }
    );
  }

  /*
   * =====================================================
   * ESTADOS ACTUALES
   * =====================================================
   */
  const ahora = Date.now();

  const expiracionQR =
    boleto?.qr_expira_en
      ? convertirFecha(
          boleto.qr_expira_en
        )
      : NaN;

  const expiracionBoleto =
    boleto?.boleto_expira_en
      ? convertirFecha(
          boleto.boleto_expira_en
        )
      : NaN;

  const qrExpirado =
    !!boleto?.qr_expira_en &&
    !Number.isNaN(expiracionQR) &&
    expiracionQR <= ahora;

  const boletoExpirado =
    !!boleto?.boleto_expira_en &&
    !Number.isNaN(expiracionBoleto) &&
    expiracionBoleto <= ahora;

  const porcentajeQR =
    segundosRestantes > 0
      ? Math.min(
          100,
          (segundosRestantes /
            60) *
            100
        )
      : 0;

  /*
   * =====================================================
   * CARGANDO
   * =====================================================
   */
  if (cargando) {
    return (
      <SafeAreaView
        style={
          styles.safeArea
        }
      >
        <View
          style={
            styles.cargandoContainer
          }
        >
          <ActivityIndicator
            size="large"
            color="#5A1B32"
          />

          <Text
            style={
              styles.textoCargando
            }
          >
            Cargando boleto...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  /*
   * =====================================================
   * SIN BOLETO
   * =====================================================
   */
  if (!boleto) {
    return (
      <SafeAreaView
        style={
          styles.safeArea
        }
      >
        <View
          style={
            styles.sinBoleto
          }
        >
          <Text
            style={
              styles.sinBoletoTitulo
            }
          >
            No tienes un boleto activo
          </Text>

          <Text
            style={
              styles.sinBoletoTexto
            }
          >
            Compra un boleto desde Inicio para
            poder mostrar tu código QR.
          </Text>

          <TouchableOpacity
            style={
              styles.botonInicio
            }
            onPress={onInicio}
          >
            <Text
              style={
                styles.botonInicioTexto
              }
            >
              Ir a Inicio
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  /*
   * =====================================================
   * PANTALLA PRINCIPAL
   * =====================================================
   */
  return (
    <SafeAreaView
      style={styles.safeArea}
    >
      <View
        style={styles.pantalla}
      >
        <View
          style={styles.contenido}
        >
          {/* QR */}
          <View
            style={
              styles.qrContainer
            }
          >
            {boleto.usado ? (
              <View
                style={
                  styles.qrInactivo
                }
              >
                <Text
                  style={
                    styles.qrInactivoTexto
                  }
                >
                  BOLETO UTILIZADO
                </Text>
              </View>
            ) : boletoExpirado ? (
              <View
                style={
                  styles.qrInactivo
                }
              >
                <Text
                  style={
                    styles.qrInactivoTexto
                  }
                >
                  BOLETO EXPIRADO
                </Text>
              </View>
            ) : boleto.qr_token &&
              !qrExpirado ? (
              <QRCode
                value={String(
                  boleto.qr_token
                )}
                size={155}
                backgroundColor="#FFFFFF"
                color="#000000"
                ecl="M"
              />
            ) : (
              <View
                style={
                  styles.qrInactivo
                }
              >
                <ActivityIndicator
                  size="large"
                  color="#5A1B32"
                />

                <Text
                  style={[
                    styles.qrInactivoTexto,
                    {
                      marginTop: 10,
                    },
                  ]}
                >
                  {regenerando
                    ? "GENERANDO QR..."
                    : "ACTUALIZANDO QR..."}
                </Text>
              </View>
            )}
          </View>

          {/* CONTADOR */}
          <View
            style={
              styles.contadorContainer
            }
          >
            <Text
              style={
                styles.iconoReloj
              }
            >
              ◷
            </Text>

            <Text
              style={
                styles.contadorTexto
              }
            >
              {boleto.usado
                ? "Boleto utilizado"
                : boletoExpirado
                ? "Boleto expirado"
                : qrExpirado
                ? regenerando
                  ? "Generando nuevo QR..."
                  : "Actualizando QR..."
                : `Vence en: ${formatearTiempo(
                    segundosRestantes
                  )}`}
            </Text>
          </View>

          {/* BARRA */}
          <View
            style={
              styles.barraFondo
            }
          >
            <View
              style={[
                styles.barraProgreso,
                {
                  width: `${porcentajeQR}%`,
                },
              ]}
            />
          </View>

          {/* DATOS */}
          {boleto && (
            <View
              style={
                styles.datosContainer
              }
            >
              <View
                style={
                  styles.columna
                }
              >
                <Text
                  style={
                    styles.etiqueta
                  }
                >
                  Serie
                </Text>

                <Text
                  style={
                    styles.valor
                  }
                >
                  {String(
                    boleto.id
                  ).padStart(
                    6,
                    "0"
                  )}
                </Text>

                <Text
                  style={
                    styles.etiqueta
                  }
                >
                  Fecha
                </Text>

                <Text
                  style={
                    styles.valor
                  }
                >
                  {formatearFecha(
                    boleto.fecha
                  )}
                </Text>

                <Text
                  style={
                    styles.etiqueta
                  }
                >
                  Ciudad
                </Text>

                <Text
                  style={
                    styles.valor
                  }
                >
                  {boleto.destino ===
                  "Valle Hermoso"
                    ? "Valle Hermoso"
                    : "Matamoros"}
                </Text>
              </View>

              <View
                style={
                  styles.columna
                }
              >
                <Text
                  style={
                    styles.etiqueta
                  }
                >
                  Folio
                </Text>

                <Text
                  style={
                    styles.valor
                  }
                >
                  {boleto.folio ??
                    ""}
                </Text>

                <Text
                  style={
                    styles.etiqueta
                  }
                >
                  Hora
                </Text>

                <Text
                  style={
                    styles.valor
                  }
                >
                  {formatearHora(
                    boleto.fecha
                  )}
                </Text>

                <Text
                  style={
                    styles.etiqueta
                  }
                >
                  Costo
                </Text>

                <Text
                  style={
                    styles.valor
                  }
                >
                  $
                  {Number(
                    boleto.monto
                  ).toFixed(2)}
                </Text>
              </View>
            </View>
          )}

          {/* DIVISOR */}
          <View
            style={
              styles.divisor
            }
          />

          {/* MATRÍCULA */}
          <Text
            style={
              styles.matricula
            }
          >
            {boleto.num_control}
          </Text>

          <Text
            style={
              styles.usuarioTexto
            }
          >
            Usuario - Matrícula
          </Text>

          {/* BOTÓN NUEVO QR */}
          {!boleto.usado &&
            !boletoExpirado && (
              <TouchableOpacity
                style={[
                  styles.botonQR,
                  (!qrExpirado ||
                    regenerando) &&
                    styles.botonQRDesactivado,
                ]}
                disabled={
                  !qrExpirado ||
                  regenerando
                }
                onPress={() =>
                  generarNuevoQR(
                    true
                  )
                }
              >
                <Text
                  style={
                    styles.iconoQR
                  }
                >
                  ⟳
                </Text>

                <Text
                  style={
                    styles.botonQRTexto
                  }
                >
                  {regenerando
                    ? "Generando..."
                    : "Generar nuevo QR"}
                </Text>
              </TouchableOpacity>
            )}

          {/* NOTA */}
          {!boleto.usado &&
            !boletoExpirado && (
              <Text
                style={styles.nota}
              >
                Boleto de un solo uso. Si vence
                sin usarse, no se cobrará.
              </Text>
            )}
        </View>
      </View>
    </SafeAreaView>
  );
}

/*
 * =====================================================
 * ESTILOS
 * =====================================================
 */

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },

  pantalla: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },

  contenido: {
    flex: 1,
    alignItems: "center",
    paddingTop: 38,
    paddingHorizontal: 30,
  },

  qrContainer: {
    width: 170,
    height: 185,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },

  qrInactivo: {
    width: 155,
    height: 155,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#EEEEEE",
    paddingHorizontal: 15,
  },

  qrInactivoTexto: {
    textAlign: "center",
    color: "#5A1B32",
    fontSize: 13,
    fontWeight: "800",
  },

  contadorContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
  },

  iconoReloj: {
    fontSize: 15,
    color: "#111111",
    marginRight: 6,
  },

  contadorTexto: {
    fontSize: 13,
    color: "#111111",
    fontWeight: "700",
  },

  barraFondo: {
    width: "100%",
    height: 8,
    backgroundColor: "#D7D7D7",
    borderRadius: 10,
    marginTop: 14,
    overflow: "hidden",
  },

  barraProgreso: {
    height: "100%",
    backgroundColor: "#5A1B32",
    borderRadius: 10,
  },

  datosContainer: {
    width: "72%",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 42,
  },

  columna: {
    width: "43%",
  },

  etiqueta: {
    fontSize: 15,
    color: "#555555",
    marginBottom: 1,
  },

  valor: {
    fontSize: 15,
    color: "#111111",
    fontWeight: "800",
    marginBottom: 12,
  },

  divisor: {
    width: "82%",
    height: 1,
    backgroundColor: "#999999",
    marginTop: 30,
  },

  matricula: {
    fontSize: 1,
    fontWeight: "700",
    color: "#111111",
    marginTop: 8,
  },

  usuarioTexto: {
    fontSize: 15,
    color: "#555555",
    marginTop: 1,
  },

  botonQR: {
    width: "88%",
    height: 45,
    borderRadius: 25,
    backgroundColor: "#5A1B32",
    marginTop: 38,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },

  botonQRDesactivado: {
    opacity: 0.35,
  },

  iconoQR: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "900",
    marginRight: 10,
  },

  botonQRTexto: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "800",
  },

  nota: {
    fontSize: 10,
    color: "#666666",
    marginTop: 11,
    textAlign: "center",
  },

  cargandoContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
  },

  textoCargando: {
    marginTop: 12,
    color: "#5A1B32",
    fontSize: 14,
    fontWeight: "600",
  },

  sinBoleto: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 35,
  },

  sinBoletoTitulo: {
    fontSize: 19,
    fontWeight: "800",
    color: "#5A1B32",
    textAlign: "center",
  },

  sinBoletoTexto: {
    fontSize: 13,
    color: "#555555",
    textAlign: "center",
    marginTop: 10,
    lineHeight: 20,
  },

  botonInicio: {
    marginTop: 25,
    backgroundColor: "#5A1B32",
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },

  botonInicioTexto: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 14,
  },
});