import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { supabase } from "../lib/supabase";

type CambiarContrasenaScreenProps = {
  onRegresar: () => void;
};

export default function CambiarContrasenaScreen({
  onRegresar,
}: CambiarContrasenaScreenProps) {
  const [nuevaContrasena, setNuevaContrasena] = useState("");
  const [confirmarContrasena, setConfirmarContrasena] =
    useState("");

  const [mostrarNueva, setMostrarNueva] = useState(false);
  const [mostrarConfirmar, setMostrarConfirmar] =
    useState(false);

  const [cargando, setCargando] = useState(false);

  const cambiarContrasena = async () => {
    if (!nuevaContrasena.trim()) {
      Alert.alert(
        "Campo requerido",
        "Escribe tu nueva contraseña."
      );
      return;
    }

    if (!confirmarContrasena.trim()) {
      Alert.alert(
        "Campo requerido",
        "Confirma tu nueva contraseña."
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
        "Verifica que ambas contraseñas sean iguales."
      );
      return;
    }

    try {
      setCargando(true);

      const {
        data: { user },
        error: errorUsuario,
      } = await supabase.auth.getUser();

      if (errorUsuario || !user) {
        Alert.alert(
          "Error",
          "No se pudo identificar tu cuenta."
        );
        return;
      }

      const { error } = await supabase.auth.updateUser({
        password: nuevaContrasena,
      });

      if (error) {
        console.log(
          "ERROR CAMBIANDO CONTRASEÑA:",
          error
        );

        Alert.alert(
          "Error",
          "No se pudo actualizar la contraseña. Inténtalo nuevamente."
        );

        return;
      }

      setNuevaContrasena("");
      setConfirmarContrasena("");

      Alert.alert(
        "Contraseña actualizada",
        "Tu contraseña se cambió correctamente.",
        [
          {
            text: "Aceptar",
            onPress: onRegresar,
          },
        ]
      );
    } catch (error) {
      console.log(
        "ERROR CAMBIANDO CONTRASEÑA:",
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
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* REGRESAR */}

        <TouchableOpacity
          style={styles.backButton}
          activeOpacity={0.7}
          onPress={onRegresar}
          disabled={cargando}
        >
          <Text style={styles.backArrow}>‹</Text>

          <Text style={styles.backText}>
            Configuración
          </Text>
        </TouchableOpacity>

        {/* TÍTULO */}

        <Text style={styles.title}>
          Cambiar contraseña
        </Text>

        <Text style={styles.description}>
          Actualiza la contraseña de tu cuenta para
          mantenerla segura.
        </Text>

        {/* FORMULARIO */}

        <View style={styles.formContainer}>
          {/* NUEVA CONTRASEÑA */}

          <Text style={styles.label}>
            Nueva contraseña
          </Text>

          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={nuevaContrasena}
              onChangeText={setNuevaContrasena}
              placeholder="Escribe tu nueva contraseña"
              placeholderTextColor="#999999"
              secureTextEntry={!mostrarNueva}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!cargando}
            />

            <TouchableOpacity
              style={styles.eyeButton}
              activeOpacity={0.7}
              onPress={() =>
                setMostrarNueva(!mostrarNueva)
              }
              disabled={cargando}
            >
              <Text style={styles.eyeText}>
                {mostrarNueva ? "Ocultar" : "Ver"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* CONFIRMAR CONTRASEÑA */}

          <Text style={styles.label}>
            Confirmar contraseña
          </Text>

          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={confirmarContrasena}
              onChangeText={setConfirmarContrasena}
              placeholder="Repite tu nueva contraseña"
              placeholderTextColor="#999999"
              secureTextEntry={!mostrarConfirmar}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!cargando}
            />

            <TouchableOpacity
              style={styles.eyeButton}
              activeOpacity={0.7}
              onPress={() =>
                setMostrarConfirmar(
                  !mostrarConfirmar
                )
              }
              disabled={cargando}
            >
              <Text style={styles.eyeText}>
                {mostrarConfirmar ? "Ocultar" : "Ver"}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.requirement}>
            La contraseña debe tener al menos 6 caracteres.
          </Text>

          {/* BOTÓN */}

          <TouchableOpacity
            style={[
              styles.changeButton,
              cargando && styles.changeButtonDisabled,
            ]}
            activeOpacity={0.8}
            onPress={cambiarContrasena}
            disabled={cargando}
          >
            {cargando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.changeButtonText}>
                Cambiar contraseña
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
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

  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
  },

  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginBottom: 24,
  },

  backArrow: {
    fontSize: 32,
    lineHeight: 30,
    color: "#5A092B",
    marginRight: 6,
    fontWeight: "300",
  },

  backText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#5A092B",
  },

  title: {
    fontSize: 25,
    fontWeight: "800",
    color: "#5A092B",
    marginBottom: 8,
  },

  description: {
    fontSize: 13,
    lineHeight: 19,
    color: "#777777",
    marginBottom: 28,
  },

  formContainer: {
    width: "100%",
  },

  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#222222",
    marginBottom: 7,
    marginLeft: 3,
  },

  inputContainer: {
    width: "100%",
    minHeight: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#E5E5E5",
  },

  input: {
    flex: 1,
    height: 50,
    paddingHorizontal: 15,
    color: "#222222",
    fontSize: 14,
  },

  eyeButton: {
    paddingHorizontal: 14,
    height: 50,
    justifyContent: "center",
  },

  eyeText: {
    color: "#5A092B",
    fontSize: 12,
    fontWeight: "800",
  },

  requirement: {
    fontSize: 11.5,
    color: "#888888",
    marginTop: -5,
    marginBottom: 25,
    marginLeft: 3,
  },

  changeButton: {
    width: "100%",
    height: 50,
    backgroundColor: "#5A092B",
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
  },

  changeButtonDisabled: {
    opacity: 0.7,
  },

  changeButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
});