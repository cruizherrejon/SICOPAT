import React, { useState } from "react";
import {
  Alert,
  Image,
  ImageBackground,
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

type NuevaContrasenaScreenProps = {
  onRegresar: () => void;
};

export default function NuevaContrasenaScreen({
  onRegresar,
}: NuevaContrasenaScreenProps) {
  const [nuevaContrasena, setNuevaContrasena] = useState("");
  const [confirmarContrasena, setConfirmarContrasena] =
    useState("");
  const [cargando, setCargando] = useState(false);

  const cambiarContrasena = async () => {
    if (!nuevaContrasena || !confirmarContrasena) {
      Alert.alert(
        "Campos incompletos",
        "Ingresa y confirma tu nueva contraseña."
      );
      return;
    }

    if (nuevaContrasena.length < 6) {
      Alert.alert(
        "Contraseña inválida",
        "La contraseña debe tener al menos 6 caracteres."
      );
      return;
    }

    if (nuevaContrasena !== confirmarContrasena) {
      Alert.alert(
        "Las contraseñas no coinciden",
        "Asegúrate de escribir la misma contraseña en ambos campos."
      );
      return;
    }

    try {
      setCargando(true);

      const { error } = await supabase.auth.updateUser({
        password: nuevaContrasena,
      });

      if (error) {
        console.log(
          "ERROR AL CAMBIAR CONTRASEÑA:",
          error
        );

        Alert.alert(
          "No se pudo cambiar",
          error.message
        );

        return;
      }

      Alert.alert(
        "Contraseña actualizada",
        "Tu contraseña se cambió correctamente. Ahora puedes iniciar sesión.",
        [
          {
            text: "Aceptar",
            onPress: async () => {
              await supabase.auth.signOut();
              onRegresar();
            },
          },
        ]
      );
    } catch (error) {
      console.log(
        "ERROR INESPERADO:",
        error
      );

      Alert.alert(
        "Error",
        "Ocurrió un problema al cambiar la contraseña."
      );
    } finally {
      setCargando(false);
    }
  };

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
              : undefined
          }
        >
          <ScrollView
            contentContainerStyle={
              styles.scrollContainer
            }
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
                Nueva contraseña
              </Text>

              <Text style={styles.description}>
                Ingresa una nueva contraseña para tu
                cuenta.
              </Text>

              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="Nueva contraseña"
                  placeholderTextColor="#B8B8B8"
                  value={nuevaContrasena}
                  onChangeText={setNuevaContrasena}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="Confirmar contraseña"
                  placeholderTextColor="#B8B8B8"
                  value={confirmarContrasena}
                  onChangeText={setConfirmarContrasena}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  cargando &&
                    styles.primaryButtonDisabled,
                ]}
                activeOpacity={0.8}
                onPress={cambiarContrasena}
                disabled={cargando}
              >
                <Text style={styles.primaryButtonText}>
                  {cargando
                    ? "Guardando..."
                    : "Cambiar contraseña"}
                </Text>
              </TouchableOpacity>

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
    marginBottom: 10,
  },

  description: {
    width: "100%",
    textAlign: "left",
    fontSize: 14,
    lineHeight: 20,
    color: "#555555",
    marginBottom: 25,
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
    fontSize: 16,
    color: "#222222",
    borderRadius: 0,
  },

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