import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  ImageBackground,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { supabase } from "../lib/supabase";

type LoginScreenProps = {
  onRegistro: () => void;
  onRecuperar: () => void;
  onLogin: () => void;
};

export default function LoginScreen({
  onRegistro,
  onRecuperar,
  onLogin,
}: LoginScreenProps) {
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");

  const [mostrarContrasena, setMostrarContrasena] =
    useState(false);

  const [cargando, setCargando] = useState(false);

  // Saber si el teclado está abierto
  const [tecladoAbierto, setTecladoAbierto] =
    useState(false);

  // =========================================================
  // DETECTAR TECLADO
  // =========================================================

  useEffect(() => {
    const mostrar = Keyboard.addListener(
      "keyboardDidShow",
      () => {
        setTecladoAbierto(true);
      }
    );

    const ocultar = Keyboard.addListener(
      "keyboardDidHide",
      () => {
        setTecladoAbierto(false);
      }
    );

    return () => {
      mostrar.remove();
      ocultar.remove();
    };
  }, []);

  // =========================================================
  // INICIAR SESIÓN
  // =========================================================

  const iniciarSesion = async () => {
    if (!correo.trim() || !contrasena) {
      Alert.alert(
        "Campos incompletos",
        "Ingresa tu correo electrónico y contraseña."
      );
      return;
    }

    try {
      setCargando(true);

      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: correo.trim(),
          password: contrasena,
        });

      if (error) {
        console.log(
          "ERROR AL INICIAR SESIÓN:",
          error
        );

        Alert.alert(
          "No se pudo iniciar sesión",
          error.message
        );

        return;
      }
console.log(
  "SESIÓN INICIADA:",
  data.user
);

console.log("EJECUTANDO onLogin");

onLogin();

    } catch (error) {
      console.log(
        "ERROR INESPERADO LOGIN:",
        error
      );

      Alert.alert(
        "Error",
        "Ocurrió un problema al iniciar sesión."
      );
    } finally {
      setCargando(false);
    }
  };

  // =========================================================
  // PANTALLA
  // =========================================================

  return (
    <ImageBackground
      source={require("../assets/background.png")}
      style={styles.background}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.safeArea}>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={
            Platform.OS === "ios"
              ? "padding"
              : "height"
          }
          keyboardVerticalOffset={
            Platform.OS === "ios" ? 0 : 20
          }
        >

          {/* =====================================================
              CONTENIDO PRINCIPAL
          ===================================================== */}

          <ScrollView
            contentContainerStyle={[
              styles.scrollContainer,
              tecladoAbierto &&
                styles.scrollContainerKeyboard,
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >

            <View style={styles.content}>

              {/* =================================================
                  LOGO
              ================================================= */}

              <Image
                source={require("../assets/logo.png")}
                style={styles.logo}
                resizeMode="contain"
                tintColor="#520C24"
              />

              {/* =================================================
                  TITULO
              ================================================= */}

              <Text style={styles.title}>
                Inicio de sesión
              </Text>

              {/* =================================================
                  CORREO
              ================================================= */}

              <View style={styles.inputContainer}>

                <TextInput
                  style={styles.input}
                  placeholder="Correo electrónico"
                  placeholderTextColor="#B8B8B8"
                  value={correo}
                  onChangeText={setCorreo}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />

              </View>

              {/* =================================================
                  CONTRASEÑA
              ================================================= */}

              <View style={styles.passwordContainer}>

                <TextInput
                  style={styles.passwordInput}
                  placeholder="Contraseña"
                  placeholderTextColor="#B8B8B8"
                  value={contrasena}
                  onChangeText={setContrasena}
                  secureTextEntry={
                    !mostrarContrasena
                  }
                  autoCapitalize="none"
                />

                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() =>
                    setMostrarContrasena(
                      !mostrarContrasena
                    )
                  }
                  activeOpacity={0.7}
                >
                  <Text style={styles.eyeText}>
                    {mostrarContrasena
                      ? "◉"
                      : "◌"}
                  </Text>
                </TouchableOpacity>

              </View>

              {/* =================================================
                  BOTÓN ACCEDER
              ================================================= */}

              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  cargando &&
                    styles.primaryButtonDisabled,
                ]}
                onPress={iniciarSesion}
                activeOpacity={0.8}
                disabled={cargando}
              >

                <Text
                  style={styles.primaryButtonText}
                >
                  {cargando
                    ? "Ingresando..."
                    : "Acceder"}
                </Text>

              </TouchableOpacity>

              {/* =================================================
                  OLVIDASTE CONTRASEÑA
              ================================================= */}

              <TouchableOpacity
                style={styles.forgotButton}
                activeOpacity={0.7}
                onPress={onRecuperar}
              >

                <Text style={styles.forgotText}>
                  ¿Olvidaste la contraseña?
                </Text>

              </TouchableOpacity>

            </View>

          </ScrollView>

          {/* =====================================================
              REGISTRO
              
              SE MANTIENE ABAJO COMO EN TU CAPTURA.
              
              SOLAMENTE SE OCULTA MIENTRAS EL TECLADO ESTÁ ABIERTO.
          ===================================================== */}

          {!tecladoAbierto && (
            <View style={styles.registerContainer}>

              <Text style={styles.registerText}>
                ¿No estás registrado todavía?
              </Text>

              <TouchableOpacity
                onPress={onRegistro}
                activeOpacity={0.7}
              >

                <Text style={styles.registerLink}>
                  {" "}Regístrate
                </Text>

              </TouchableOpacity>

            </View>
          )}

        </KeyboardAvoidingView>

      </SafeAreaView>
    </ImageBackground>
  );
}

// =========================================================
// ESTILOS
// =========================================================

const styles = StyleSheet.create({

  flex: {
    flex: 1,
  },

  background: {
    flex: 1,
    backgroundColor: "#5D0B2D",
  },

  safeArea: {
    flex: 1,
  },

  // =======================================================
  // CONTENIDO NORMAL
  // =======================================================

  scrollContainer: {
    flexGrow: 1,

    justifyContent: "center",

    paddingHorizontal: 32,

    paddingVertical: 45,
  },

  // =======================================================
  // CONTENIDO CUANDO APARECE EL TECLADO
  // =======================================================

  scrollContainerKeyboard: {
    justifyContent: "flex-start",

    paddingTop: 25,

    paddingBottom: 30,
  },

  content: {
    width: "100%",

    maxWidth: 430,

    alignSelf: "center",

    alignItems: "center",

    backgroundColor: "transparent",

    paddingHorizontal: 25,

    paddingVertical: 25,
  },

  // =======================================================
  // LOGO
  // =======================================================

  logo: {
    width: 300,

    height: 125,

    alignSelf: "center",

    marginBottom: 5,

    transform: [
      {
        translateX: -15,
      },
    ],
  },

  // =======================================================
  // TITULO
  // =======================================================

  title: {
    width: "100%",

    textAlign: "left",

    fontSize: 16,

    fontWeight: "bold",

    color: "#520C24",

    marginBottom: 28,
  },

  // =======================================================
  // CORREO
  // =======================================================

  inputContainer: {
    width: "100%",

    marginBottom: 15,
  },

  input: {
    width: "100%",

    height: 50,

    backgroundColor: "#f0f0f0",

    borderBottomWidth: 3,

    borderBottomColor: "#DFAE72",

    paddingHorizontal: 12,

    fontSize: 16,

    color: "#222222",

    borderRadius: 0,
  },

  // =======================================================
  // CONTRASEÑA
  // =======================================================

  passwordContainer: {
    width: "100%",

    height: 50,

    flexDirection: "row",

    alignItems: "center",

    backgroundColor: "#f0f0f0",

    borderBottomWidth: 3,

    borderBottomColor: "#DFAE72",

    marginBottom: 11,
  },

  passwordInput: {
    flex: 1,

    height: "100%",

    paddingHorizontal: 12,

    fontSize: 16,

    color: "#222222",
  },

  eyeButton: {
    width: 50,

    height: "100%",

    justifyContent: "center",

    alignItems: "center",
  },

  eyeText: {
    fontSize: 21,

    color: "#520C24",
  },

  // =======================================================
  // BOTÓN ACCEDER
  // =======================================================

  primaryButton: {
    width: "100%",

    height: 45,

    backgroundColor: "#650A30",

    borderRadius: 30,

    justifyContent: "center",

    alignItems: "center",

    marginTop: 35,

    shadowColor: "#000",

    shadowOffset: {
      width: 0,
      height: 3,
    },

    shadowOpacity: 0.12,

    shadowRadius: 4,

    elevation: 4,
  },

  primaryButtonDisabled: {
    opacity: 0.6,
  },

  primaryButtonText: {
    color: "#FFFFFF",

    fontSize: 17,

    fontWeight: "700",
  },

  // =======================================================
  // OLVIDASTE CONTRASEÑA
  // =======================================================

  forgotButton: {
    alignItems: "center",

    marginTop: 25,
  },

  forgotText: {
    color: "#555555",

    fontSize: 14,
  },

  // =======================================================
  // REGISTRO ABAJO
  // =======================================================

  registerContainer: {
    width: "100%",

    flexDirection: "row",

    justifyContent: "center",

    alignItems: "center",

    paddingHorizontal: 20,

    paddingTop: 8,

    paddingBottom: 18,
  },

  registerText: {
    color: "#FFFFFF",

    fontSize: 13,
  },

  registerLink: {
    color: "#FFFFFF",

    fontSize: 13,

    fontWeight: "600",

    textDecorationLine: "underline",
  },

});