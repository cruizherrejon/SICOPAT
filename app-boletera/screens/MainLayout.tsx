import React from "react";
import {
  Image,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type MainLayoutProps = {
  children: React.ReactNode;
  pantallaActiva: "inicio" | "qr" | "configuracion";
  onInicio: () => void;
  onQR: () => void;
  onConfiguracion: () => void;
};

export default function MainLayout({
  children,
  pantallaActiva,
  onInicio,
  onQR,
  onConfiguracion,
}: MainLayoutProps) {
  return (
    <View style={styles.container}>

      {/* HEADER FIJO */}
      <View style={styles.topBar}>
        <SafeAreaView style={styles.topSafeArea}>
          <Image
            source={require("../assets/logo.png")}
            style={styles.logo}
            resizeMode="contain"
            tintColor="#FFFFFF"
          />
        </SafeAreaView>
      </View>

      {/* CONTENIDO */}
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.contenido}>
          {children}
        </View>

        {/* MENU INFERIOR FIJO */}
        <View style={styles.bottomBar}>

          {/* QR */}
          <TouchableOpacity
            style={
              pantallaActiva === "qr"
                ? styles.botonActivo
                : styles.iconoBoton
            }
            activeOpacity={0.8}
            onPress={onQR}
          >
            <Image
              source={require("../assets/krs.png")}
              style={[
                styles.qrImagen,
                pantallaActiva === "qr" && styles.qrImagenActivo,
              ]}
              resizeMode="contain"
            />
          </TouchableOpacity>

          {/* INICIO */}
          <TouchableOpacity
            style={
              pantallaActiva === "inicio"
                ? styles.homeBotonActivo
                : styles.iconoBoton
            }
            activeOpacity={0.8}
            onPress={onInicio}
          >
            <Text
              style={
                pantallaActiva === "inicio"
                  ? styles.homeIconActivo
                  : styles.homeIcon
              }
            >
              ⌂
            </Text>
          </TouchableOpacity>

          {/* CONFIGURACIÓN */}
          <TouchableOpacity
            style={
              pantallaActiva === "configuracion"
                ? styles.botonActivo
                : styles.iconoBoton
            }
            activeOpacity={0.8}
            onPress={onConfiguracion}
          >
            <Text
              style={
                pantallaActiva === "configuracion"
                  ? styles.configIconActivo
                  : styles.configIcon
              }
            >
              ⚙
            </Text>
          </TouchableOpacity>

        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },

  /* =========================
     HEADER
  ========================= */

  topBar: {
    height: 70,
    backgroundColor: "#650A30",
  },

  topSafeArea: {
    flex: 1,
    justifyContent: "center",
    alignItems: "flex-start",
  },

  logo: {
    width: 110,
    height: 80,
    marginLeft: 15,
    marginTop: 15,
  },

  /* =========================
     CONTENIDO
  ========================= */

  safeArea: {
    flex: 1,
  },

  contenido: {
    flex: 1,
    paddingBottom: 70,
  },

  /* =========================
     MENU INFERIOR
  ========================= */

  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 70,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 35,
  },

  iconoBoton: {
    width: 50,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
  },

  /* PASTILLA ACTIVA */
  botonActivo: {
    width: 90,
    height: 48,
    borderRadius: 25,
    backgroundColor: "#650A30",
    alignItems: "center",
    justifyContent: "center",
  },

  homeBotonActivo: {
    width: 90,
    height: 48,
    borderRadius: 25,
    backgroundColor: "#650A30",
    alignItems: "center",
    justifyContent: "center",
  },

  /* =========================
     QR
  ========================= */

  qrImagen: {
    width: 32,
    height: 32,
  },

  qrImagenActivo: {
    tintColor: "#FFFFFF",
  },

  /* =========================
     INICIO
  ========================= */

  homeIcon: {
    fontSize: 34,
    color: "#000000",
    lineHeight: 38,
  },

  homeIconActivo: {
    fontSize: 34,
    color: "#FFFFFF",
    lineHeight: 38,
  },

  /* =========================
     CONFIGURACIÓN
  ========================= */

  configIcon: {
    fontSize: 30,
    color: "#000000",
  },

  configIconActivo: {
    fontSize: 30,
    color: "#FFFFFF",
  },
});