import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { supabase } from "../lib/supabase";

type DatosPersonalesScreenProps = {
  onRegresar: () => void;
};

type DatosEstudiante = {
  nombre: string;
  num_control: number;
  correo: string;
  carrera: string;
  grupo: string;
  turno: string;
};

export default function DatosPersonalesScreen({
  onRegresar,
}: DatosPersonalesScreenProps) {
  const [datos, setDatos] =
    useState<DatosEstudiante | null>(null);

  const [cargando, setCargando] =
    useState(true);

  const cargarDatos = async () => {
    try {
      setCargando(true);

      console.log(
        "========================================"
      );
      console.log(
        "CARGANDO DATOS PERSONALES"
      );
      console.log(
        "========================================"
      );

      // =====================================================
      // USUARIO AUTENTICADO
      // =====================================================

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

      console.log(
        "USUARIO:",
        user.id
      );

      // =====================================================
      // OBTENER NÚMERO DE CONTROL
      // =====================================================

      const {
        data: registro,
        error: errorRegistro,
      } = await supabase
        .from("tabla_registro_estudiantes")
        .select(
          "num_control, correo, nombre"
        )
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
          "NO SE ENCONTRÓ REGISTRO DEL ESTUDIANTE"
        );

        return;
      }

      console.log(
        "REGISTRO:",
        registro
      );

      // =====================================================
      // OBTENER INFORMACIÓN DEL ESTUDIANTE
      // =====================================================

      const {
        data: estudiante,
        error: errorEstudiante,
      } = await supabase
        .from("tabla_estudiantes_autorizados")
        .select(
          "nombre, num_control, correo, carrera, grupo, turno"
        )
        .eq(
          "num_control",
          registro.num_control
        )
        .maybeSingle();

      if (errorEstudiante) {
        console.log(
          "ERROR OBTENIENDO ESTUDIANTE:",
          errorEstudiante
        );

        return;
      }

      if (!estudiante) {
        console.log(
          "NO SE ENCONTRÓ ESTUDIANTE AUTORIZADO"
        );

        return;
      }

      console.log(
        "ESTUDIANTE:",
        estudiante
      );

      // =====================================================
      // GUARDAR DATOS
      // =====================================================

      setDatos({
        nombre:
          estudiante.nombre ||
          registro.nombre ||
          "No disponible",

        num_control:
          Number(
            estudiante.num_control ??
              registro.num_control
          ),

        correo:
          estudiante.correo ||
          registro.correo ||
          "No disponible",

        carrera:
          estudiante.carrera ||
          "No disponible",

        grupo:
          estudiante.grupo ||
          "No disponible",

        turno:
          estudiante.turno ||
          "No disponible",
      });

      console.log(
        "DATOS PERSONALES CARGADOS"
      );
    } catch (error) {
      console.log(
        "ERROR CARGANDO DATOS PERSONALES:",
        error
      );
    } finally {
      setCargando(false);
    }
  };

  // =========================================================
  // CARGAR AL ABRIR
  // =========================================================

  useEffect(() => {
    cargarDatos();
  }, []);

  // =========================================================
  // CARGANDO
  // =========================================================

  if (cargando) {
    return (
      <SafeAreaView
        style={styles.safeArea}
      >
        <View
          style={styles.loadingContainer}
        >
          <ActivityIndicator
            size="large"
            color="#5A092B"
          />

          <Text
            style={styles.loadingText}
          >
            Cargando tus datos...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // =========================================================
  // INTERFAZ
  // =========================================================

  return (
    <SafeAreaView
      style={styles.safeArea}
    >
      <ScrollView
        contentContainerStyle={
          styles.scrollContainer
        }
        showsVerticalScrollIndicator={
          false
        }
      >
        {/* =================================================
            ENCABEZADO
            ================================================= */}

        <View
          style={styles.header}
        >
          <TouchableOpacity
            style={styles.backButton}
            activeOpacity={0.7}
            onPress={onRegresar}
          >
            <Text
              style={styles.backArrow}
            >
              ‹
            </Text>
          </TouchableOpacity>

          <Text
            style={styles.title}
          >
            Datos personales
          </Text>
        </View>

        {/* =================================================
            DESCRIPCIÓN
            ================================================= */}

        <Text
          style={styles.description}
        >
          Información registrada de tu cuenta
          de estudiante.
        </Text>

        {/* =================================================
            DATOS
            ================================================= */}

        <View
          style={styles.dataContainer}
        >
          {/* NOMBRE */}

          <View
            style={styles.dataRow}
          >
            <Text
              style={styles.label}
            >
              Nombre completo
            </Text>

            <Text
              style={styles.value}
            >
              {datos?.nombre ||
                "No disponible"}
            </Text>
          </View>

          {/* NÚMERO DE CONTROL */}

          <View
            style={styles.dataRow}
          >
            <Text
              style={styles.label}
            >
              Número de control
            </Text>

            <Text
              style={styles.value}
            >
              {datos?.num_control ||
                "No disponible"}
            </Text>
          </View>

          {/* CORREO */}

          <View
            style={styles.dataRow}
          >
            <Text
              style={styles.label}
            >
              Correo institucional
            </Text>

            <Text
              style={styles.value}
            >
              {datos?.correo ||
                "No disponible"}
            </Text>
          </View>

          {/* CARRERA */}

          <View
            style={styles.dataRow}
          >
            <Text
              style={styles.label}
            >
              Carrera
            </Text>

            <Text
              style={styles.value}
            >
              {datos?.carrera ||
                "No disponible"}
            </Text>
          </View>

          {/* GRUPO */}

          <View
            style={styles.dataRow}
          >
            <Text
              style={styles.label}
            >
              Grupo
            </Text>

            <Text
              style={styles.value}
            >
              {datos?.grupo ||
                "No disponible"}
            </Text>
          </View>

          {/* TURNO */}

          <View
            style={[
              styles.dataRow,
              styles.lastDataRow,
            ]}
          >
            <Text
              style={styles.label}
            >
              Turno
            </Text>

            <Text
              style={styles.value}
            >
              {datos?.turno ||
                "No disponible"}
            </Text>
          </View>
        </View>

        {/* =================================================
            BOTÓN REGRESAR
            ================================================= */}
      </ScrollView>
    </SafeAreaView>
  );
}

// ===========================================================
// ESTILOS
// ===========================================================

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F3F3F3",
  },

  scrollContainer: {
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 100,
  },

  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#777777",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    elevation: 1,
  },

  backArrow: {
    fontSize: 32,
    color: "#5A092B",
    marginTop: -3,
  },

  title: {
    flex: 1,
    fontSize: 25,
    fontWeight: "800",
    color: "#5A092B",
  },

  description: {
    fontSize: 13,
    color: "#777777",
    lineHeight: 19,
    marginBottom: 22,
  },

  dataContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    overflow: "hidden",
    elevation: 1,
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.04,
    shadowRadius: 5,
  },

  dataRow: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },

  lastDataRow: {
    borderBottomWidth: 0,
  },

  label: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#888888",
    marginBottom: 5,
  },

  value: {
    fontSize: 15,
    fontWeight: "600",
    color: "#222222",
  },

  returnButton: {
    width: "100%",
    height: 50,
    backgroundColor: "#5A092B",
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
  },

  returnButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
});