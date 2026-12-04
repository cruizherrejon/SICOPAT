import React from "react";
import {
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type AcercaDeScreenProps = {
  onRegresar: () => void;
};

export default function AcercaDeScreen({
  onRegresar,
}: AcercaDeScreenProps) {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Botón regresar */}
        <TouchableOpacity
          style={styles.botonRegresar}
          activeOpacity={0.7}
          onPress={onRegresar}
        >
          <Text style={styles.botonRegresarTexto}>‹ Configuración</Text>
        </TouchableOpacity>

        {/* Encabezado */}
        <View style={styles.encabezado}>
          <Image
            source={require("../assets/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />

          <Text style={styles.titulo}>Acerca de la aplicación</Text>

          <Text style={styles.descripcion}>
            Información sobre la aplicación SICOPAT y su propósito.
          </Text>
        </View>

        {/* Información de la aplicación */}
        <View style={styles.contenedor}>
          <View style={styles.seccion}>
            <Text style={styles.etiqueta}>Nombre de la aplicación</Text>
            <Text style={styles.valor}>SICOPAT</Text>
          </View>

          <View style={styles.separador} />

          <View style={styles.seccion}>
            <Text style={styles.etiqueta}>Versión</Text>
            <Text style={styles.valor}>1.0.0</Text>
          </View>

          <View style={styles.separador} />

          <View style={styles.seccion}>
            <Text style={styles.etiqueta}>Institución</Text>
            <Text style={styles.valor}>
              Universidad Tecnológica de Matamoros
            </Text>
          </View>
        </View>

        {/* Descripción */}
        <View style={styles.contenedor}>
          <Text style={styles.tituloSeccion}>Sobre SICOPAT</Text>

          <Text style={styles.texto}>
            SICOPAT es una aplicación desarrollada para facilitar la gestión
            y utilización del servicio de transporte universitario.
          </Text>

          <Text style={styles.texto}>
            La aplicación permite a los estudiantes consultar su información,
            administrar su cuenta, consultar movimientos y utilizar boletos
            digitales para el acceso al servicio de transporte.
          </Text>
        </View>

        {/* Créditos */}
        <View style={styles.contenedor}>
          <Text style={styles.tituloSeccion}>Créditos</Text>

          <Text style={styles.texto}>
            Sistema desarrollado para la Universidad Tecnológica de Matamoros.
          </Text>

          <Text style={styles.textoFinal}>
            © 2026 Universidad Tecnológica de Matamoros
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F2F2F2",
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 30,
  },

  botonRegresar: {
    alignSelf: "flex-start",
    marginBottom: 18,
  },

  botonRegresarTexto: {
    color: "#5A092B",
    fontSize: 16,
    fontWeight: "600",
  },

  encabezado: {
    alignItems: "center",
    marginBottom: 24,
  },

  logo: {
    width: 120,
    height: 70,
    marginBottom: 10,
  },

  titulo: {
    color: "#5A092B",
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
  },

  descripcion: {
    color: "#666666",
    fontSize: 14,
    textAlign: "center",
    marginTop: 7,
    lineHeight: 20,
  },

  contenedor: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 18,
    marginBottom: 16,
  },

  seccion: {
    paddingVertical: 4,
  },

  etiqueta: {
    color: "#777777",
    fontSize: 13,
    marginBottom: 5,
  },

  valor: {
    color: "#222222",
    fontSize: 16,
    fontWeight: "600",
  },

  separador: {
    height: 1,
    backgroundColor: "#E5E5E5",
    marginVertical: 14,
  },

  tituloSeccion: {
    color: "#5A092B",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
  },

  texto: {
    color: "#555555",
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 10,
  },

  textoFinal: {
    color: "#777777",
    fontSize: 13,
    marginTop: 8,
    textAlign: "center",
  },
});