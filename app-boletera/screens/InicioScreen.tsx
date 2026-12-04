import React, { useEffect, useState } from "react";
import * as Crypto from "expo-crypto";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { supabase } from "../lib/supabase";

type InicioScreenProps = {
  nombreUsuario: string;
  onHistorial?: () => void;
};

type Destino = "matamoros" | "valle" | null;

type Movimiento = {
  id: number | string;
  destino: string;
  monto: number;
  fecha: string;
  estatus: string;
};

let saldoCache: number | null = null;
let movimientosCache: Movimiento[] = [];

export default function InicioScreen({
  nombreUsuario,
  onHistorial,
}: InicioScreenProps) {
  const [destinoSeleccionado, setDestinoSeleccionado] =
    useState<Destino>(null);

  const [saldo, setSaldo] = useState<number | null>(
    saldoCache
  );

  const [cargandoSaldo, setCargandoSaldo] =
    useState(false);

  const [comprando, setComprando] =
    useState(false);

  const [movimientos, setMovimientos] =
    useState<Movimiento[]>(
      movimientosCache
    );

  const [cargandoMovimientos, setCargandoMovimientos] =
    useState(false);

  // =====================================================
  // CARGAR DATOS AL ENTRAR A INICIO
  // =====================================================

useEffect(() => {
  cargarSaldo();
  cargarMovimientos();

  // =====================================================
  // ESCUCHAR CAMBIOS DE SALDO EN TIEMPO REAL
  // =====================================================

  const canalSaldo = supabase
    .channel("cambios-saldo-inicio")
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "tabla_saldos",
      },
      (payload) => {
        console.log(
          "CAMBIO DE SALDO RECIBIDO:",
          payload.new
        );

        const nuevoSaldo = Number(
          payload.new?.saldo
        );

        if (Number.isNaN(nuevoSaldo)) {
          return;
        }

        // Actualizar inmediatamente el saldo
        saldoCache = nuevoSaldo;
        setSaldo(nuevoSaldo);
      }
    )
    .subscribe((status) => {
      console.log(
        "ESTADO REALTIME SALDO:",
        status
      );
    });

  // =====================================================
  // LIMPIAR SUSCRIPCIÓN
  // =====================================================

  return () => {
    supabase.removeChannel(canalSaldo);
  };
}, []);

  // =====================================================
  // OBTENER SALDO DEL ESTUDIANTE
  // =====================================================

  const cargarSaldo = async () => {
    try {
      const {
        data: { user },
        error: errorUsuario,
      } = await supabase.auth.getUser();

      if (errorUsuario) {
        console.log(
          "ERROR OBTENIENDO USUARIO:",
          errorUsuario
        );
        return;
      }

      if (!user) {
        console.log(
          "NO HAY USUARIO AUTENTICADO"
        );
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

      if (errorRegistro) {
        console.log(
          "ERROR OBTENIENDO REGISTRO DEL ESTUDIANTE:",
          errorRegistro
        );
        return;
      }

      if (!registro) {
        console.log(
          "NO SE ENCONTRÓ REGISTRO DEL ESTUDIANTE"
        );
        return;
      }

      console.log(
        "NUMERO DE CONTROL:",
        registro.num_control
      );

      const {
        data: datosSaldo,
        error: errorSaldo,
      } = await supabase
        .from("tabla_saldos")
        .select("saldo")
        .eq(
          "num_control",
          registro.num_control
        )
        .maybeSingle();

      if (errorSaldo) {
        console.log(
          "ERROR OBTENIENDO SALDO:",
          errorSaldo
        );
        return;
      }

      if (!datosSaldo) {
        console.log(
          "NO SE ENCONTRÓ SALDO PARA EL ESTUDIANTE:",
          registro.num_control
        );

        saldoCache = 0;
        setSaldo(0);

        return;
      }

      const nuevoSaldo = Number(
        datosSaldo.saldo
      );

      console.log(
        "SALDO OBTENIDO:",
        nuevoSaldo
      );

      saldoCache = nuevoSaldo;
      setSaldo(nuevoSaldo);
    } catch (error) {
      console.log(
        "ERROR CARGANDO SALDO:",
        error
      );
    } finally {
      setCargandoSaldo(false);
    }
  };

  // =====================================================
  // OBTENER MOVIMIENTOS
  // =====================================================

  const cargarMovimientos = async () => {
    try {
      const {
        data: { user },
        error: errorUsuario,
      } = await supabase.auth.getUser();

      if (errorUsuario || !user) {
        console.log(
          "ERROR OBTENIENDO USUARIO:",
          errorUsuario
        );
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

      console.log(
        "REGISTRO ESTUDIANTE:",
        registro
      );

      console.log(
        "ERROR REGISTRO:",
        errorRegistro
      );

      if (errorRegistro || !registro) {
        console.log(
          "NO SE ENCONTRÓ EL REGISTRO DEL ESTUDIANTE"
        );
        return;
      }

      console.log(
        "BUSCANDO MOVIMIENTOS PARA:",
        registro.num_control
      );

      const {
        data,
        error,
      } = await supabase
        .from("tabla_transacciones")
        .select(
          "id, num_control, destino, monto, fecha, turno, estatus, codigo_boleto"
        )
        .eq(
          "num_control",
          registro.num_control
        )
        .order("fecha", {
          ascending: false,
        })
        .limit(6);

      console.log(
        "MOVIMIENTOS OBTENIDOS:",
        data
      );

      console.log(
        "ERROR OBTENIENDO MOVIMIENTOS:",
        error
      );

      if (error) {
        return;
      }

      const nuevosMovimientos =
        data || [];

      movimientosCache =
        nuevosMovimientos;

      setMovimientos(
        nuevosMovimientos
      );
    } catch (error) {
      console.log(
        "ERROR GENERAL MOVIMIENTOS:",
        error
      );
    } finally {
      setCargandoMovimientos(false);
    }
  };

  // =====================================================
  // MOVIMIENTOS QUE SE MOSTRARÁN EN INICIO
  // =====================================================

  const movimientosMostrados =
    movimientos.slice(0, 5);

  // =====================================================
  // FORMATEAR FECHA DEL MOVIMIENTO
  // =====================================================

  const formatearFechaMovimiento = (
    fecha: string
  ) => {
    const fechaMovimiento =
      new Date(fecha);

    if (
      Number.isNaN(
        fechaMovimiento.getTime()
      )
    ) {
      return "Fecha no disponible";
    }

    const ahora = new Date();

    const inicioHoy = new Date(
      ahora.getFullYear(),
      ahora.getMonth(),
      ahora.getDate()
    );

    const inicioFecha = new Date(
      fechaMovimiento.getFullYear(),
      fechaMovimiento.getMonth(),
      fechaMovimiento.getDate()
    );

    const diferenciaDias =
      Math.floor(
        (inicioHoy.getTime() -
          inicioFecha.getTime()) /
          (1000 * 60 * 60 * 24)
      );

    const hora =
      fechaMovimiento.toLocaleTimeString(
        "es-MX",
        {
          hour: "2-digit",
          minute: "2-digit",
        }
      );

    if (diferenciaDias === 0) {
      return `Hoy, ${hora}`;
    }

    if (diferenciaDias === 1) {
      return `Ayer, ${hora}`;
    }

    return `${fechaMovimiento.toLocaleDateString(
      "es-MX"
    )} · ${hora}`;
  };

  // =====================================================
  // SELECCIONAR DESTINO
  // =====================================================

  const seleccionarDestino = (
    destino: "matamoros" | "valle"
  ) => {
    if (
      destinoSeleccionado === destino
    ) {
      setDestinoSeleccionado(null);
    } else {
      setDestinoSeleccionado(
        destino
      );
    }
  };

  // =====================================================
  // PRECIO
  // =====================================================

  const precio =
    destinoSeleccionado ===
    "matamoros"
      ? 10
      : destinoSeleccionado ===
        "valle"
      ? 20
      : 0;

 // =====================================================
// GENERAR CÓDIGO DEL BOLETO
// =====================================================

const generarCodigoBoleto = () => {
  return Crypto.randomUUID();
};

// =====================================================
// GENERAR FOLIO DEL BOLETO
// =====================================================

const generarFolio = () => {
  const uuid = Crypto.randomUUID();

  return `TM-${uuid
    .replace(/-/g, "")
    .substring(0, 8)
    .toUpperCase()}`;
};

  // =====================================================
  // COMPRAR BOLETO
  // =====================================================

  const comprarBoleto = async () => {
    try {
      if (comprando) {
        return;
      }

      if (!destinoSeleccionado) {
        Alert.alert(
          "Selecciona un destino",
          "Debes seleccionar Matamoros o Valle Hermoso antes de comprar."
        );
        return;
      }

      if (saldo === null) {
        Alert.alert(
          "Saldo no disponible",
          "No se pudo obtener tu saldo. Intenta nuevamente."
        );
        return;
      }

      setComprando(true);

      const {
        data: { user },
        error: errorUsuario,
      } = await supabase.auth.getUser();

      if (errorUsuario || !user) {
        console.log(
          "ERROR OBTENIENDO USUARIO:",
          errorUsuario
        );

        Alert.alert(
          "Error",
          "No se pudo identificar al estudiante."
        );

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

      if (
        errorRegistro ||
        !registro
      ) {
        console.log(
          "ERROR OBTENIENDO ESTUDIANTE:",
          errorRegistro
        );

        Alert.alert(
          "Error",
          "No se encontró la información del estudiante."
        );

        return;
      }

      const numControl =
        registro.num_control;

      // =================================================
      // VERIFICAR BOLETO ACTIVO
      // =================================================

      const {
        data: boletoActivo,
        error: errorBoletoActivo,
      } = await supabase
        .from("tabla_transacciones")
        .select(
          `
          id,
          estatus,
          usado,
          boleto_expira_en
        `
        )
        .eq(
          "num_control",
          numControl
        )
        .eq(
          "estatus",
          "activo"
        )
        .eq(
          "usado",
          false
        )
        .order("fecha", {
          ascending: false,
        })
        .limit(1)
        .maybeSingle();

      if (errorBoletoActivo) {
        console.log(
          "ERROR VERIFICANDO BOLETO ACTIVO:",
          errorBoletoActivo
        );

        Alert.alert(
          "Error",
          "No se pudo verificar si ya tienes un boleto activo."
        );

        return;
      }

      if (boletoActivo) {
        const ahora = new Date();

        if (
          !boletoActivo.boleto_expira_en
        ) {
          Alert.alert(
            "Ya tienes un boleto",
            "Ya tienes un boleto activo. Debes utilizarlo o esperar a que termine su vigencia antes de comprar otro."
          );

          return;
        }

        const expiracionBoleto =
          new Date(
            boletoActivo.boleto_expira_en
          );

        if (
          ahora < expiracionBoleto
        ) {
          Alert.alert(
            "Ya tienes un boleto activo",
            "No puedes comprar otro boleto mientras tengas uno activo. Utiliza tu boleto actual o espera a que expire."
          );

          return;
        }
      }

      // =================================================
      // COMPROBAR SALDO
      // =================================================

      if (saldo < precio) {
        Alert.alert(
          "Saldo insuficiente",
          `Tu saldo actual es de $${saldo.toFixed(
            2
          )} y el boleto cuesta $${precio.toFixed(
            2
          )}.`
        );
        return;
      }

      // =================================================
      // OBTENER TURNO
      // =================================================

      const {
        data: estudiante,
        error: errorEstudiante,
      } = await supabase
        .from(
          "tabla_estudiantes_autorizados"
        )
        .select("turno")
        .eq(
          "num_control",
          numControl
        )
        .maybeSingle();

      if (errorEstudiante) {
        console.log(
          "ERROR OBTENIENDO TURNO:",
          errorEstudiante
        );

        Alert.alert(
          "Error",
          "No se pudo obtener el turno del estudiante."
        );

        return;
      }

      if (!estudiante) {
        Alert.alert(
          "Error",
          "No se encontró al estudiante en la lista autorizada."
        );

        return;
      }

      const turno =
        estudiante.turno ||
        "sin_turno";

      // =================================================
      // GENERAR CÓDIGO DEL BOLETO
      // =================================================

const codigoBoleto =
  generarCodigoBoleto();

const folio =
  generarFolio();

      const destino =
        destinoSeleccionado ===
        "matamoros"
          ? "Matamoros"
          : "Valle Hermoso";

      // =================================================
      // GENERAR QR TEMPORAL
      // =================================================

      const qrToken =
        Crypto.randomUUID();

      const ahora = new Date();

      const qrExpiraEn =
        new Date(
          ahora.getTime() +
            1 * 60 * 1000
        );

      const boletoExpiraEn =
        new Date(
          ahora.getTime() +
            2 * 60 * 60 * 1000
        );

      const nuevoSaldo =
        saldo - precio;

      // =================================================
      // ACTUALIZAR SALDO
      // =================================================

      const {
        error: errorActualizandoSaldo,
      } = await supabase
        .from("tabla_saldos")
        .update({
          saldo: nuevoSaldo,
          actualizado_en:
            ahora.toISOString(),
        })
        .eq(
          "num_control",
          numControl
        );

      if (errorActualizandoSaldo) {
        console.log(
          "ERROR ACTUALIZANDO SALDO:",
          errorActualizandoSaldo
        );

        Alert.alert(
          "Error",
          "No se pudo descontar el saldo."
        );

        return;
      }

      // =================================================
      // REGISTRAR TRANSACCIÓN
      // =================================================

     const {
  error: errorTransaccion,
} = await supabase
  .from("tabla_transacciones")
  .insert({
    num_control:
      numControl,

    destino: destino,

    monto: precio,

    fecha:
      ahora.toISOString(),

    turno: turno,

    estatus: "activo",

    codigo_boleto:
      codigoBoleto,

    folio:
      folio,

    qr_token:
      qrToken,

    qr_expira_en:
      qrExpiraEn.toISOString(),

    boleto_expira_en:
      boletoExpiraEn.toISOString(),

    usado: false,

    usado_en: null,
  });
      // =================================================
      // SI FALLA LA TRANSACCIÓN
      // =================================================

      if (errorTransaccion) {
        console.log(
          "ERROR REGISTRANDO TRANSACCIÓN:",
          errorTransaccion
        );

        await supabase
          .from("tabla_saldos")
          .update({
            saldo: saldo,
            actualizado_en:
              new Date().toISOString(),
          })
          .eq(
            "num_control",
            numControl
          );

        Alert.alert(
          "Error",
          "No se pudo registrar el boleto. El saldo no fue descontado."
        );

        return;
      }

      // =================================================
      // ACTUALIZAR SALDO LOCAL
      // =================================================

      saldoCache = nuevoSaldo;
      setSaldo(nuevoSaldo);

      // =================================================
      // ACTUALIZAR MOVIMIENTOS
      // =================================================
  await cargarMovimientos();

      setDestinoSeleccionado(null);

    } catch (error) {
      console.log("ERROR AL REALIZAR LA COMPRA:", error);

      Alert.alert(
        "Error",
        "Ocurrió un error al realizar la compra."
      );
    } finally {
      setComprando(false);
    }
  };

  // =====================================================
  // INTERFAZ
  // =====================================================

  return (
    <SafeAreaView
      style={styles.safeArea}
    >
      <ScrollView
        contentContainerStyle={
          styles.scrollContent
        }
        showsVerticalScrollIndicator={
          false
        }
      >
        {/* SALUDO */}

        <View
          style={
            styles.saludoContainer
          }
        >
          <Text style={styles.saludo}>
            Hola,
          </Text>

          <Text
            style={styles.subtitulo}
          >
            {nombreUsuario
              ? nombreUsuario
                  .trim()
                  .split(" ")
                  .slice(0, 2)
                  .join(" ")
              : ""}
          </Text>
        </View>

        {/* SALDO */}

        <View
          style={styles.saldoCard}
        >
          <Text
            style={styles.saldoTitulo}
          >
            Saldo disponible
          </Text>

          <Text
            style={styles.saldo}
          >
            {saldo === null
              ? "—"
              : `$${saldo.toFixed(2)}`}
          </Text>

          <TouchableOpacity
            style={
              styles.recargarBoton
            }
            activeOpacity={0.8}
          >
            <Text
              style={
                styles.recargarTexto
              }
            >
              Recargar saldo en
              ventanilla
            </Text>
          </TouchableOpacity>
        </View>

        {/* COMPRAR BOLETO */}

        <View
          style={styles.boletoCard}
        >
          <Text
            style={styles.boletoTitulo}
          >
            Comprar boleto
          </Text>

          <Text
            style={styles.seleccionTexto}
          >
            Selecciona tu destino
          </Text>

          <View
            style={
              styles.destinosContainer
            }
          >
            <TouchableOpacity
              style={[
                styles.destino,
                destinoSeleccionado ===
                  "matamoros" &&
                  styles.destinoSeleccionado,
              ]}
              activeOpacity={0.8}
              onPress={() =>
                seleccionarDestino(
                  "matamoros"
                )
              }
            >
              <Text
                style={[
                  styles.destinoNombre,
                  destinoSeleccionado ===
                    "matamoros" &&
                    styles.textoSeleccionado,
                ]}
              >
                Matamoros
              </Text>

              <Text
                style={[
                  styles.destinoPrecio,
                  destinoSeleccionado ===
                    "matamoros" &&
                    styles.textoSeleccionado,
                ]}
              >
                $10.00
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.destino,
                destinoSeleccionado ===
                  "valle" &&
                  styles.destinoSeleccionado,
              ]}
              activeOpacity={0.8}
              onPress={() =>
                seleccionarDestino(
                  "valle"
                )
              }
            >
              <Text
                style={[
                  styles.destinoNombre,
                  destinoSeleccionado ===
                    "valle" &&
                    styles.textoSeleccionado,
                ]}
              >
                Valle Hermoso
              </Text>

              <Text
                style={[
                  styles.destinoPrecio,
                  destinoSeleccionado ===
                    "valle" &&
                    styles.textoSeleccionado,
                ]}
              >
                $20.00
              </Text>
            </TouchableOpacity>
          </View>

          {/* TOTAL */}

          <View
            style={
              styles.totalContainer
            }
          >
            <Text
              style={styles.totalTexto}
            >
              Total
            </Text>

            <Text
              style={styles.totalPrecio}
            >
              ${precio.toFixed(2)}
            </Text>
          </View>

          {/* COMPRAR */}

          <TouchableOpacity
            style={[
              styles.comprarBoton,
              comprando &&
                styles.comprarBotonDesactivado,
            ]}
            activeOpacity={0.8}
            onPress={comprarBoleto}
            disabled={comprando}
          >
            <Text
              style={styles.comprarTexto}
            >
              {comprando
                ? "Procesando..."
                : "Comprar boleto"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* MOVIMIENTOS */}

        <View
          style={
            styles.movimientosContainer
          }
        >
          <Text
            style={
              styles.movimientosTitulo
            }
          >
            Movimientos recientes
          </Text>

          {movimientos.length === 0 ? (
            <Text
              style={
                styles.movimientosVacio
              }
            >
              Aún no tienes
              movimientos.
            </Text>
          ) : (
            <>
              {movimientosMostrados.map(
                (movimiento) => (
                  <View
                    style={
                      styles.movimiento
                    }
                    key={String(
                      movimiento.id
                    )}
                  >
                    <View
                      style={
                        styles.movimientoInfo
                      }
                    >
                      <Text
                        style={
                          styles.movimientoTitulo
                        }
                      >
                        Boleto{" "}
                        {
                          movimiento.destino
                        }
                      </Text>

                      <Text
                        style={
                          styles.movimientoFecha
                        }
                      >
                        {formatearFechaMovimiento(
                          movimiento.fecha
                        )}
                      </Text>
                    </View>

                    <Text
                      style={
                        styles.movimientoPrecio
                      }
                    >
                      -$
                      {Number(
                        movimiento.monto
                      ).toFixed(2)}
                    </Text>
                  </View>
                )
              )}

              {/* VER TODO */}

              {movimientos.length > 5 && (
                <TouchableOpacity
                  style={
                    styles.verTodoBoton
                  }
                  activeOpacity={0.7}
                  onPress={onHistorial}
                >
                  <Text
                    style={
                      styles.verTodoTexto
                    }
                  >
                    Ver todo
                  </Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 90,
  },

  saludoContainer: {
    marginBottom: 18,
  },

  saludo: {
    fontSize: 24,
    fontWeight: "700",
    color: "#000000",
  },

  subtitulo: {
    fontSize: 19,
    color: "#000000",
    marginTop: 4,
  },

  saldoCard: {
    backgroundColor: "#DDB586",
    borderRadius: 18,
    padding: 25,
    marginBottom: 20,
    elevation: 3,
  },

  saldoTitulo: {
    fontSize: 20,
    color: "#ffffff",
  },

  saldo: {
    fontSize: 34,
    fontWeight: "700",
    color: "#ffffff",
    marginTop: 7,
  },

  recargarBoton: {
    alignSelf: "flex-start",
    marginTop: 12,
  },

  recargarTexto: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "600",
  },

  boletoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 20,
    marginBottom: 18,
    elevation: 3,
  },

  boletoTitulo: {
    fontSize: 21,
    fontWeight: "700",
    color: "#000000",
  },

  seleccionTexto: {
    fontSize: 14,
    color: "#666666",
    marginTop: 5,
    marginBottom: 15,
  },

  destinosContainer: {
    flexDirection: "row",
    gap: 10,
  },

  destino: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#D9D9D9",
    borderRadius: 12,
    padding: 14,
    backgroundColor: "#FFFFFF",
  },

  destinoSeleccionado: {
    backgroundColor: "#650A30",
    borderColor: "#650A30",
  },

  destinoNombre: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333333",
  },

  destinoPrecio: {
    fontSize: 18,
    fontWeight: "700",
    color: "#650A30",
    marginTop: 8,
  },

  textoSeleccionado: {
    color: "#FFFFFF",
  },

  totalContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 18,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: "#EEEEEE",
  },

  totalTexto: {
    fontSize: 16,
    color: "#555555",
  },

  totalPrecio: {
    fontSize: 22,
    fontWeight: "700",
    color: "#650A30",
  },

  comprarBoton: {
    backgroundColor: "#650A30",
    borderRadius: 12,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
  },

  comprarBotonDesactivado: {
    opacity: 0.6,
  },

  comprarTexto: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  movimientosContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 20,
    marginBottom: 20,
    elevation: 3,
  },

  movimientosTitulo: {
    fontSize: 20,
    fontWeight: "700",
    color: "#650A30",
    marginBottom: 15,
  },

  movimientosVacio: {
    fontSize: 14,
    color: "#888888",
    textAlign: "center",
    paddingVertical: 15,
  },

  movimiento: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },

  movimientoInfo: {
    flex: 1,
  },

  movimientoTitulo: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333333",
  },

  movimientoFecha: {
    fontSize: 13,
    color: "#888888",
    marginTop: 3,
  },

  movimientoPrecio: {
    fontSize: 15,
    fontWeight: "700",
    color: "#C0392B",
  },

  verTodoBoton: {
    alignSelf: "flex-start",
    marginTop: 12,
  },

  verTodoTexto: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
});