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

type RecuperarContrasenaScreenProps = {
  onRegresar: () => void;
};

export default function RecuperarContrasenaScreen({
  onRegresar,
}: RecuperarContrasenaScreenProps) {
  const [correo, setCorreo] = useState("");
  const [cargando, setCargando] = useState(false);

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
  // ENVIAR ENLACE DE RECUPERACIÓN
  // =========================================================

  const enviarEnlace = async () => {
    if (!correo.trim()) {
      Alert.alert(
        "Correo incompleto",
        "Ingresa tu correo electrónico."
      );
      return;
    }

    if (!correo.includes("@")) {
      Alert.alert(
        "Correo inválido",
        "Ingresa un correo electrónico válido."
      );
      return;
    }

    try {
      setCargando(true);

      console.log(
        "ENVIANDO RECUPERACIÓN A:",
        correo.trim()
      );

      const { data, error } =
        await supabase.auth.resetPasswordForEmail(
          correo.trim(),
          {
            redirectTo:
              "proyectosicopat://reset-password",
          }
        );

      console.log(
        "RESPUESTA RECUPERACIÓN:",
        data
      );

      console.log(
        "ERROR RECUPERACIÓN:",
        error
      );

      if (error) {
        console.log(
          "ERROR COMPLETO:",
          error
        );

        Alert.alert(
          "No se pudo enviar",
          `${error.message}\n\nCódigo: ${
            error.status ||
            error.code ||
            "sin código"
          }`
        );

        return;
      }

      Alert.alert(
        "Correo enviado",
        `Si existe una cuenta asociada a este correo, recibirás un enlace para restablecer tu contraseña.\n\n${correo.trim()}`
      );

    } catch (error) {
      console.log(
        "ERROR INESPERADO:",
        error
      );

      Alert.alert(
        "Error",
        "Ocurrió un problema al enviar el correo."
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
                Recuperar contraseña
              </Text>

              {/* =================================================
                  DESCRIPCIÓN
              ================================================= */}

              <Text style={styles.description}>
                Ingresa tu correo electrónico y te
                enviaremos un enlace para restablecer
                tu contraseña.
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
                  BOTÓN
              ================================================= */}

              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  cargando &&
                    styles.primaryButtonDisabled,
                ]}
                activeOpacity={0.8}
                onPress={enviarEnlace}
                disabled={cargando}
              >
                <Text
                  style={styles.primaryButtonText}
                >
                  {cargando
                    ? "Enviando..."
                    : "Enviar enlace"}
                </Text>
              </TouchableOpacity>

              {/* =================================================
                  REGRESAR AL LOGIN
              ================================================= */}

              <TouchableOpacity
                onPress={onRegresar}
                style={styles.backButton}
                activeOpacity={0.7}
              >
                <Text style={styles.backButtonText}>
                  ← Regresar al inicio de sesión
                </Text>
              </TouchableOpacity>

            </View>

          </ScrollView>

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
    transform: [{ translateX: -15 }],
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
    marginBottom: 10,
  },

  // =======================================================
  // DESCRIPCIÓN
  // =======================================================

  description: {
    width: "100%",
    textAlign: "left",
    fontSize: 14,
    lineHeight: 20,
    color: "#555555",
    marginBottom: 25,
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
  // BOTÓN
  // =======================================================

  primaryButton: {
    width: "100%",
    height: 45,

    backgroundColor: "#650A30",

    borderRadius: 30,

    justifyContent: "center",
    alignItems: "center",

    marginTop: 30,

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
  // REGRESAR
  // =======================================================

  backButton: {
    alignItems: "center",
    marginTop: 25,
  },

  backButtonText: {
    color: "#520C24",
    fontSize: 14,
    fontWeight: "600",
  },

});