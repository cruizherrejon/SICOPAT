import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { supabase } from "../lib/supabase";

type HistorialMovimientosScreenProps = {
  onRegresar: () => void;
};

type Movimiento = {
  id: number | string;
  destino: string;
  monto: number;
  fecha: string;
  estatus: string;
};

export default function HistorialMovimientosScreen({
  onRegresar,
}: HistorialMovimientosScreenProps) {
  const [movimientos, setMovimientos] =
    useState<Movimiento[]>([]);

  const [cargando, setCargando] =
    useState(true);

  // =====================================================
  // CARGAR TODOS LOS MOVIMIENTOS
  // =====================================================

  useEffect(() => {
    cargarMovimientos();
  }, []);

  const cargarMovimientos = async () => {
    try {
      setCargando(true);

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

      if (errorRegistro) {
        console.log(
          "ERROR OBTENIENDO REGISTRO:",
          errorRegistro
        );
        return;
      }

      if (!registro) {
        console.log(
          "NO SE ENCONTRÓ EL REGISTRO DEL ESTUDIANTE"
        );
        return;
      }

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
        });

      if (error) {
        console.log(
          "ERROR OBTENIENDO MOVIMIENTOS:",
          error
        );
        return;
      }

      setMovimientos(data || []);
    } catch (error) {
      console.log(
        "ERROR GENERAL HISTORIAL:",
        error
      );
    } finally {
      setCargando(false);
    }
  };

  // =====================================================
  // FORMATEAR FECHA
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
        {/* ENCABEZADO */}

        <View
          style={styles.header}
        >
          <TouchableOpacity
            style={styles.regresarBoton}
            activeOpacity={0.7}
            onPress={onRegresar}
          >
            <Text
              style={styles.regresarTexto}
            >
              ‹
            </Text>
          </TouchableOpacity>

          <View
            style={styles.headerTexto}
          >
            <Text
              style={styles.titulo}
            >
              Historial de movimientos
            </Text>

            <Text
              style={styles.descripcion}
            >
              Consulta todos tus movimientos
              y compras de boletos.
            </Text>
          </View>
        </View>

        {/* MOVIMIENTOS */}

        <View
          style={styles.movimientosContainer}
        >
          {cargando ? (
            <Text
              style={styles.mensaje}
            >
              Cargando movimientos...
            </Text>
          ) : movimientos.length === 0 ? (
            <Text
              style={styles.mensaje}
            >
              Aún no tienes movimientos.
            </Text>
          ) : (
            movimientos.map(
              (movimiento) => (
                <View
                  style={styles.movimiento}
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
            )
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

  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 22,
  },

  regresarBoton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },

  regresarTexto: {
    fontSize: 38,
    lineHeight: 40,
    color: "#650A30",
    fontWeight: "300",
  },

  headerTexto: {
    flex: 1,
  },

  titulo: {
    fontSize: 24,
    fontWeight: "700",
    color: "#000000",
  },

  descripcion: {
    fontSize: 14,
    color: "#777777",
    marginTop: 5,
    lineHeight: 20,
  },

  movimientosContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 5,
    elevation: 3,
  },

  movimiento: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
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
    marginTop: 4,
  },

  movimientoPrecio: {
    fontSize: 15,
    fontWeight: "700",
    color: "#C0392B",
    marginLeft: 15,
  },

  mensaje: {
    fontSize: 14,
    color: "#888888",
    textAlign: "center",
    paddingVertical: 25,
  },
});