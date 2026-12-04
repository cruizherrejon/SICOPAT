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

export default function RegistroScreen() {
  const [pantalla, setPantalla] = useState<
    "registro" | "verificacion"
  >("registro");

  const [nombre, setNombre] = useState("");
  const [numeroControl, setNumeroControl] = useState("");
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [confirmarContrasena, setConfirmarContrasena] =
    useState("");

  const [mostrarContrasena, setMostrarContrasena] =
    useState(false);

  const [mostrarConfirmacion, setMostrarConfirmacion] =
    useState(false);

  const [codigo, setCodigo] = useState("");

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
  // COMPROBAR ESTUDIANTE Y CREAR CUENTA
  // =========================================================

  const continuarRegistro = async () => {
    if (
      !nombre.trim() ||
      !numeroControl.trim() ||
      !correo.trim() ||
      !contrasena ||
      !confirmarContrasena
    ) {
      Alert.alert(
        "Campos incompletos",
        "Por favor completa todos los campos."
      );
      return;
    }

    if (contrasena !== confirmarContrasena) {
      Alert.alert(
        "Contraseñas diferentes",
        "Las contraseñas no coinciden."
      );
      return;
    }

    if (contrasena.length < 6) {
      Alert.alert(
        "Contraseña inválida",
        "La contraseña debe tener al menos 6 caracteres."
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

    const numeroControlNumerico = Number(numeroControl);

    if (isNaN(numeroControlNumerico)) {
      Alert.alert(
        "Número de control inválido",
        "El número de control debe contener solamente números."
      );
      return;
    }

    try {
      setCargando(true);

      // =====================================================
      // BUSCAR ESTUDIANTE
      // =====================================================

      const { data, error } = await supabase
        .from("tabla_estudiantes_autorizados")
        .select("id, num_control, correo")
        .eq("num_control", numeroControlNumerico)
        .maybeSingle();

      console.log("RESULTADO DE ESTUDIANTE:", data);
      console.log("ERROR:", error);

      if (error) {
        console.log(
          "ERROR COMPLETO DE SUPABASE:",
          error
        );

        Alert.alert(
          "Error de Supabase",
          `${error.message}\n\nCódigo: ${
            error.code || "sin código"
          }`
        );

        return;
      }

      if (!data) {
        Alert.alert(
          "Estudiante no encontrado",
          "El número de control y correo ingresados no coinciden con un estudiante registrado."
        );

        return;
      }

      console.log("Estudiante encontrado:", data);

      // =====================================================
      // CREAR CUENTA EN SUPABASE AUTH
      // =====================================================

      const { data: authData, error: authError } =
        await supabase.auth.signUp({
          email: correo.trim(),
          password: contrasena,
          options: {
            data: {
              nombre: nombre.trim(),
              num_control: numeroControlNumerico,
            },
          },
        });

      if (authError) {
        console.log(
          "ERROR AL CREAR CUENTA:",
          authError
        );

        Alert.alert(
          "No se pudo crear la cuenta",
          `${authError.message}\n\nCódigo: ${
            authError.status || "sin código"
          }`
        );

        return;
      }

      console.log(
        "CUENTA CREADA EN AUTH:",
        authData.user
      );

      Alert.alert(
        "Cuenta creada",
        `Se creó tu cuenta correctamente.\n\nRevisa tu correo institucional:\n${correo.trim()}\n\nAhí encontrarás el mensaje de verificación.`
      );

      setCodigo("");
      setPantalla("verificacion");
    } catch (error) {
      console.log("ERROR INESPERADO:", error);

      Alert.alert(
        "Error",
        "Ocurrió un problema al comunicarse con Supabase."
      );
    } finally {
      setCargando(false);
    }
  };

  // =========================================================
  // VERIFICAR CÓDIGO
  // =========================================================

  const confirmarCodigo = async () => {
    if (codigo.length !== 8) {
      Alert.alert(
        "Código incompleto",
        "Ingresa el código de 8 dígitos."
      );
      return;
    }

    try {
      setCargando(true);

      const { data, error } =
        await supabase.auth.verifyOtp({
          email: correo.trim(),
          token: codigo.trim(),
          type: "signup",
        });

      if (error) {
        console.log(
          "ERROR AL VERIFICAR CÓDIGO:",
          error
        );

        Alert.alert(
          "Código incorrecto",
          `${error.message}\n\nCódigo: ${
            error.status || "sin código"
          }`
        );

        return;
      }

      console.log("CUENTA VERIFICADA:", data);

      const usuario = data.user;

      if (!usuario) {
        Alert.alert(
          "Error",
          "La cuenta fue verificada, pero no se pudo obtener el usuario."
        );
        return;
      }

      console.log("UUID DEL USUARIO:", usuario.id);

      // =====================================================
      // GUARDAR EN tabla_registro_estudiantes
      // =====================================================

      const {
        data: registro,
        error: registroError,
      } = await supabase
        .from("tabla_registro_estudiantes")
        .insert({
          correo_id: usuario.id,
          num_control: Number(numeroControl),
          correo: correo.trim(),
          nombre: nombre.trim(),
        })
        .select()
        .single();

      if (registroError) {
        console.log(
          "ERROR AL GUARDAR ESTUDIANTE:",
          registroError
        );

        Alert.alert(
          "Cuenta verificada",
          `Tu correo fue verificado correctamente, pero no se pudo guardar tu registro.\n\n${registroError.message}`
        );

        return;
      }

      console.log(
        "ESTUDIANTE REGISTRADO:",
        registro
      );

      Alert.alert(
        "Registro completado",
        "Tu cuenta fue verificada y tu registro se guardó correctamente."
      );
    } catch (error) {
      console.log(
        "ERROR INESPERADO:",
        error
      );

      Alert.alert(
        "Error",
        "Ocurrió un problema al completar el registro."
      );
    } finally {
      setCargando(false);
    }
  };

  // =========================================================
  // REENVIAR CÓDIGO
  // =========================================================

  const reenviarCodigo = async () => {
    try {
      setCargando(true);

      console.log(
        "REENVIANDO CÓDIGO A:",
        correo.trim()
      );

      const { data, error } =
        await supabase.auth.resend({
          type: "signup",
          email: correo.trim(),
        });

      console.log(
        "RESPUESTA RESEND:",
        data
      );

      console.log(
        "ERROR RESEND:",
        error
      );

      if (error) {
        Alert.alert(
          "No se pudo reenviar",
          `${error.message}\n\nCódigo: ${
            error.status ||
            error.code ||
            "sin código"
          }`
        );

        return;
      }

      setCodigo("");

      Alert.alert(
        "Código reenviado",
        `Se envió un nuevo código de verificación a:\n\n${correo.trim()}`
      );
    } catch (error) {
      console.log(
        "ERROR INESPERADO RESEND:",
        error
      );

      Alert.alert(
        "Error",
        "Ocurrió un problema al reenviar el código."
      );
    } finally {
      setCargando(false);
    }
  };

  // =========================================================
  // PANTALLA DE VERIFICACIÓN
  // =========================================================

  if (pantalla === "verificacion") {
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
                styles.scrollContainerVerification,
                tecladoAbierto &&
                  styles.scrollContainerKeyboard,
              ]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.content}>
                <Image
                  source={require("../assets/logo.png")}
                  style={styles.logo}
                  resizeMode="contain"
                  tintColor="#520C24"
                />

                <Text style={styles.title}>
                  Verificación de cuenta
                </Text>

                <Text style={styles.description}>
                  Ingresa el código de 8 dígitos
                  que enviamos a tu correo
                  institucional.
                </Text>

                <Text
                  style={
                    styles.correoVerificacion
                  }
                >
                  {correo}
                </Text>

                <TextInput
                  style={[
                    styles.input,
                    styles.codigoInput,
                  ]}
                  placeholder="Codigo de verificación"
                  placeholderTextColor="#B8B8B8"
                  value={codigo}
                  onChangeText={(texto) =>
                    setCodigo(
                      texto
                        .replace(/[^0-9]/g, "")
                        .slice(0, 8)
                    )
                  }
                  keyboardType="number-pad"
                  maxLength={8}
                />

                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    cargando &&
                      styles.primaryButtonDisabled,
                  ]}
                  onPress={confirmarCodigo}
                  activeOpacity={0.8}
                  disabled={cargando}
                >
                  <Text
                    style={
                      styles.primaryButtonText
                    }
                  >
                    Confirmar
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() =>
                    setPantalla("registro")
                  }
                  style={styles.backButton}
                >
                  <Text
                    style={styles.backButtonText}
                  >
                    ← Regresar al registro
                  </Text>
                </TouchableOpacity>

                <View
                  style={styles.resendContainer}
                >
                  <Text style={styles.resendText}>
                    ¿No recibiste el código?{" "}
                  </Text>

                  <TouchableOpacity
                    onPress={reenviarCodigo}
                    disabled={cargando}
                    activeOpacity={0.6}
                  >
                    <Text
                      style={styles.resendBold}
                    >
                      Reenviar código
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </ImageBackground>
    );
  }

  // =========================================================
  // PANTALLA DE REGISTRO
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
              {/* LOGO */}

              <Image
                source={require("../assets/logo.png")}
                style={styles.logo}
                resizeMode="contain"
                tintColor="#520C24"
              />

              {/* TITULO */}

              <Text style={styles.title}>
                Crear cuenta
              </Text>

              <Text style={styles.subtitle}>
                Regístrate con tus datos
                institucionales
              </Text>

              {/* NOMBRE */}

              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="Nombre completo"
                  placeholderTextColor="#B8B8B8"
                  value={nombre}
                  onChangeText={setNombre}
                  autoCapitalize="words"
                />
              </View>

              {/* NUMERO DE CONTROL */}

              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="Número de control"
                  placeholderTextColor="#B8B8B8"
                  value={numeroControl}
                  onChangeText={(texto) =>
                    setNumeroControl(
                      texto.replace(
                        /[^0-9]/g,
                        ""
                      )
                    )
                  }
                  keyboardType="number-pad"
                />
              </View>

              {/* CORREO */}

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

              {/* CONTRASEÑA */}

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
                  onPress={() => {
                    setMostrarContrasena(
                      !mostrarContrasena
                    );
                    setMostrarConfirmacion(false);
                  }}
                >
                  <Text style={styles.eyeText}>
                    {mostrarContrasena
                      ? "◉"
                      : "◌"}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* CONFIRMAR CONTRASEÑA */}

              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Confirmar contraseña"
                  placeholderTextColor="#B8B8B8"
                  value={confirmarContrasena}
                  onChangeText={
                    setConfirmarContrasena
                  }
                  secureTextEntry={
                    !mostrarConfirmacion
                  }
                  autoCapitalize="none"
                />

                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => {
                    setMostrarConfirmacion(
                      !mostrarConfirmacion
                    );
                    setMostrarContrasena(false);
                  }}
                >
                  <Text style={styles.eyeText}>
                    {mostrarConfirmacion
                      ? "◉"
                      : "◌"}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* BOTÓN CONTINUAR */}

              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  cargando &&
                    styles.primaryButtonDisabled,
                ]}
                onPress={continuarRegistro}
                activeOpacity={0.8}
                disabled={cargando}
              >
                <Text
                  style={
                    styles.primaryButtonText
                  }
                >
                  {cargando
                    ? "Creando cuenta..."
                    : "Continuar"}
                </Text>
              </TouchableOpacity>

              <Text style={styles.infoText}></Text>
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

  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingVertical: 45,
  },

  scrollContainerVerification: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingVertical: 45,
  },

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

  logo: {
    width: 300,
    height: 125,
    alignSelf: "center",
    marginBottom: 5,
    transform: [{ translateX: -15 }],
  },

  title: {
    width: "100%",
    textAlign: "left",
    fontSize: 16,
    fontWeight: "bold",
    color: "#520C24",
    marginBottom: 5,
  },

  subtitle: {
    width: "100%",
    textAlign: "left",
    fontSize: 13,
    color: "#030303",
    marginBottom: 20,
  },

  description: {
    fontSize: 15,
    lineHeight: 21,
    color: "#555555",
    marginBottom: 12,
  },

  correoVerificacion: {
    fontSize: 15,
    fontWeight: "600",
    color: "#520C24",
    marginBottom: 20,
  },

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
    fontSize: 15,
    color: "#222222",
    borderRadius: 0,
  },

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

  codigoInput: {
    textAlign: "center",
    fontSize: 15,
    letterSpacing: 4,
    marginBottom: 20,
  },

  primaryButton: {
    width: "100%",
    height: 45,
    backgroundColor: "#650A30",
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 11,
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

  infoText: {
    textAlign: "center",
    color: "#777777",
    fontSize: 12,
    lineHeight: 17,
    marginTop: 18,
  },

  backButton: {
    alignItems: "center",
    marginTop: 18,
  },

  backButtonText: {
    color: "#520C24",
    fontSize: 14,
    fontWeight: "600",
  },

  resendContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 18,
  },

  resendText: {
    color: "#777777",
    fontSize: 13,
  },

  resendBold: {
    color: "#520C24",
    fontSize: 13,
    fontWeight: "700",
  },
});