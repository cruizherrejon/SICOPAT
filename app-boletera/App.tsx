import React, { useEffect, useState } from "react";
import { Linking, View } from "react-native";

import { supabase } from "./lib/supabase";

import LoginScreen from "./screens/LoginScreen";
import RegistroScreen from "./screens/RegistroScreen";
import RecuperarContrasenaScreen from "./screens/RecuperarContrasenaScreen";
import NuevaContrasenaScreen from "./screens/NuevaContrasenaScreen";
import InicioScreen from "./screens/InicioScreen";
import QRScreen from "./screens/QRScreen";
import SettingsScreen from "./screens/SettingsScreen";
import DatosPersonalesScreen from "./screens/DatosPersonalesScreen";
import CambiarContrasenaScreen from "./screens/CambiarContrasenaScreen";
import AcercaDeScreen from "./screens/AcercaDeScreen";
import HistorialMovimientosScreen from "./screens/HistorialMovimientosScreen";
import MainLayout from "./screens/MainLayout";

export default function App() {
  const [pantalla, setPantalla] = useState<
    | "login"
    | "registro"
    | "recuperar"
    | "nuevaContrasena"
    | "inicio"
    | "qr"
    | "configuracion"
  >("login");

  const [nombreUsuario, setNombreUsuario] = useState("");

  // =========================================================
  // SUBPANTALLA DE CONFIGURACIÓN
  // =========================================================

  const [configuracionVista, setConfiguracionVista] =
    useState<
      | "principal"
      | "datosPersonales"
      | "cambiarContrasena"
      | "acercaDe"
    >("principal");

  // =========================================================
  // SUBPANTALLA DE INICIO
  // =========================================================

  const [inicioVista, setInicioVista] =
    useState<"principal" | "historial">(
      "principal"
    );

  // =========================================================
  // CARGAR USUARIO
  // =========================================================

// =========================================================
// CARGAR USUARIO
// =========================================================

useEffect(() => {
  const cargarUsuario = async () => {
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

        setNombreUsuario("");
        return;
      }

      if (!user) {
        console.log(
          "NO HAY USUARIO AUTENTICADO"
        );

        setNombreUsuario("");
        return;
      }

      const {
        data: registro,
        error: errorRegistro,
      } = await supabase
        .from("tabla_registro_estudiantes")
        .select("num_control, nombre")
        .eq("correo_id", user.id)
        .maybeSingle();

      if (errorRegistro) {
        console.log(
          "ERROR OBTENIENDO REGISTRO:",
          errorRegistro
        );

        setNombreUsuario("");
        return;
      }

      if (!registro) {
        console.log(
          "NO SE ENCONTRÓ REGISTRO DEL ESTUDIANTE"
        );

        setNombreUsuario("");
        return;
      }

      console.log(
        "REGISTRO ENCONTRADO:",
        registro
      );

      // -------------------------------------------------------
      // SI EL REGISTRO YA TIENE NOMBRE
      // -------------------------------------------------------

      if (registro.nombre?.trim()) {
        console.log(
          "NOMBRE CARGADO DESDE REGISTRO:",
          registro.nombre
        );

        setNombreUsuario(
          registro.nombre.trim()
        );

        return;
      }

      // -------------------------------------------------------
      // SI NO TIENE NOMBRE, BUSCARLO EN AUTORIZADOS
      // -------------------------------------------------------

      const {
        data: estudiante,
        error: errorEstudiante,
      } = await supabase
        .from("tabla_estudiantes_autorizados")
        .select("nombre")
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

        setNombreUsuario("");
        return;
      }

      if (estudiante?.nombre?.trim()) {
        setNombreUsuario(
          estudiante.nombre.trim()
        );

        return;
      }

      setNombreUsuario("");

    } catch (error) {
      console.log(
        "ERROR CARGANDO USUARIO:",
        error
      );

      setNombreUsuario("");
    }
  };

  // Cargar el usuario que ya tenga sesión al abrir la aplicación
  cargarUsuario();

  // =========================================================
  // ESCUCHAR CAMBIOS DE SESIÓN
  // =========================================================

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(
    (event) => {
      console.log(
        "CAMBIO DE AUTENTICACIÓN:",
        event
      );

      if (
        event === "SIGNED_IN" ||
        event === "TOKEN_REFRESHED" ||
        event === "USER_UPDATED"
      ) {
        // Esperamos al siguiente ciclo para evitar
        // conflictos con el proceso interno de Supabase.
        setTimeout(() => {
          cargarUsuario();
        }, 0);
      }

      if (event === "SIGNED_OUT") {
        // Limpiar inmediatamente los datos
        // del usuario anterior.
        setNombreUsuario("");
      }
    }
  );

  return () => {
    subscription.unsubscribe();
  };
}, []);

  // =========================================================
  // ENLACE DE RECUPERACIÓN DE CONTRASEÑA
  // =========================================================

  useEffect(() => {
    const procesarEnlace = async (
      url: string | null | undefined
    ) => {
      if (!url) return;

      console.log(
        "ENLACE RECIBIDO:",
        url
      );

      if (
        !url.startsWith(
          "proyectosicopat://reset-password"
        )
      ) {
        return;
      }

      try {
        const partes = url.split("#");

        if (partes.length < 2) {
          console.log(
            "El enlace no contiene tokens."
          );

          setPantalla(
            "nuevaContrasena"
          );

          return;
        }

        const parametros =
          new URLSearchParams(
            partes[1]
          );

        const accessToken =
          parametros.get(
            "access_token"
          );

        const refreshToken =
          parametros.get(
            "refresh_token"
          );

        if (
          !accessToken ||
          !refreshToken
        ) {
          console.log(
            "No se recibieron los tokens de recuperación."
          );

          return;
        }

        const { error } =
          await supabase.auth.setSession({
            access_token:
              accessToken,
            refresh_token:
              refreshToken,
          });

        if (error) {
          console.log(
            "ERROR AL CREAR SESIÓN:",
            error
          );

          return;
        }

        console.log(
          "SESIÓN DE RECUPERACIÓN CREADA"
        );

        setPantalla(
          "nuevaContrasena"
        );
      } catch (error) {
        console.log(
          "ERROR PROCESANDO ENLACE:",
          error
        );
      }
    };

    Linking.getInitialURL().then(
      procesarEnlace
    );

    const subscription =
      Linking.addEventListener(
        "url",
        ({ url }) => {
          procesarEnlace(url);
        }
      );

    return () => {
      subscription.remove();
    };
  }, []);

  // =========================================================
  // REGISTRO
  // =========================================================

  if (pantalla === "registro") {
    return <RegistroScreen />;
  }

  // =========================================================
  // RECUPERAR CONTRASEÑA
  // =========================================================

  if (pantalla === "recuperar") {
    return (
      <RecuperarContrasenaScreen
        onRegresar={() =>
          setPantalla("login")
        }
      />
    );
  }

  // =========================================================
  // NUEVA CONTRASEÑA
  // =========================================================

  if (
    pantalla === "nuevaContrasena"
  ) {
    return (
      <NuevaContrasenaScreen
        onRegresar={() =>
          setPantalla("login")
        }
      />
    );
  }

  // =========================================================
  // LOGIN
  // =========================================================

  if (pantalla === "login") {
    return (
      <LoginScreen
        onRegistro={() =>
          setPantalla("registro")
        }
        onRecuperar={() =>
          setPantalla("recuperar")
        }
        onLogin={() =>
          setPantalla("inicio")
        }
      />
    );
  }

  // =========================================================
  // APP PRINCIPAL
  // =========================================================

  return (
    <MainLayout
      pantallaActiva={pantalla}

      onInicio={() => {
        // Regresar siempre a la pantalla principal de Inicio
        setInicioVista("principal");

        // También reiniciamos Configuración
        setConfiguracionVista(
          "principal"
        );

        setPantalla("inicio");
      }}

      onQR={() => {
        setInicioVista("principal");

        setConfiguracionVista(
          "principal"
        );

        setPantalla("qr");
      }}

      onConfiguracion={() => {
        setInicioVista("principal");

        setConfiguracionVista(
          "principal"
        );

        setPantalla("configuracion");
      }}
    >
      {/* =====================================================
          INICIO
          ===================================================== */}

      <View
        style={{
          flex: 1,
          display:
            pantalla === "inicio"
              ? "flex"
              : "none",
        }}
      >
        {/* =================================================
            INICIO PRINCIPAL
            ================================================= */}

        <View
          style={{
            flex: 1,
            display:
              inicioVista ===
              "principal"
                ? "flex"
                : "none",
          }}
        >
          <InicioScreen
            nombreUsuario={
              nombreUsuario
            }
            onHistorial={() =>
              setInicioVista(
                "historial"
              )
            }
          />
        </View>

        {/* =================================================
            HISTORIAL DE MOVIMIENTOS

            Sigue dentro de Inicio.
            NO es una pestaña principal.
            ================================================= */}

        <View
          style={{
            flex: 1,
            display:
              inicioVista ===
              "historial"
                ? "flex"
                : "none",
          }}
        >
          <HistorialMovimientosScreen
            onRegresar={() =>
              setInicioVista(
                "principal"
              )
            }
          />
        </View>
      </View>

      {/* =====================================================
          QR
          ===================================================== */}

      <View
        style={{
          flex: 1,
          display:
            pantalla === "qr"
              ? "flex"
              : "none",
        }}
      >
        <QRScreen />
      </View>

      {/* =====================================================
          CONFIGURACIÓN
          ===================================================== */}

      <View
        style={{
          flex: 1,
          display:
            pantalla ===
            "configuracion"
              ? "flex"
              : "none",
        }}
      >
        {/* =================================================
            CONFIGURACIÓN PRINCIPAL
            ================================================= */}

        <View
          style={{
            flex: 1,
            display:
              configuracionVista ===
              "principal"
                ? "flex"
                : "none",
          }}
        >
          <SettingsScreen
            nombreUsuario={
              nombreUsuario
            }

            onCerrarSesion={() => {
              setConfiguracionVista(
                "principal"
              );

              setPantalla("login");
            }}

            onDatosPersonales={() => {
              setConfiguracionVista(
                "datosPersonales"
              );
            }}

            onCambiarContrasena={() => {
              setConfiguracionVista(
                "cambiarContrasena"
              );
            }}

            onAcercaDe={() => {
              setConfiguracionVista(
                "acercaDe"
              );
            }}
          />
        </View>

        {/* =================================================
            DATOS PERSONALES
            ================================================= */}

        <View
          style={{
            flex: 1,
            display:
              configuracionVista ===
              "datosPersonales"
                ? "flex"
                : "none",
          }}
        >
          <DatosPersonalesScreen
            onRegresar={() => {
              setConfiguracionVista(
                "principal"
              );
            }}
          />
        </View>

        {/* =================================================
            CAMBIAR CONTRASEÑA
            ================================================= */}

        <View
          style={{
            flex: 1,
            display:
              configuracionVista ===
              "cambiarContrasena"
                ? "flex"
                : "none",
          }}
        >
          <CambiarContrasenaScreen
            onRegresar={() => {
              setConfiguracionVista(
                "principal"
              );
            }}
          />
        </View>

        {/* =================================================
            ACERCA DE LA APLICACIÓN
            ================================================= */}

        <View
          style={{
            flex: 1,
            display:
              configuracionVista ===
              "acercaDe"
                ? "flex"
                : "none",
          }}
        >
          <AcercaDeScreen
            onRegresar={() => {
              setConfiguracionVista(
                "principal"
              );
            }}
          />
        </View>
      </View>
    </MainLayout>
  );
}