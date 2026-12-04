import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";

import { File } from "expo-file-system";
import {
  UserRound,
  LockKeyhole,
  Info,
} from "lucide-react-native";

import { supabase } from "../lib/supabase";

/*
 * =========================================================
 * CACHÉ DE FOTO
 * =========================================================
 */

const fotosCache: {
  [numControl: number]: string;
} = {};

let numControlCache: number | null = null;

type SettingsScreenProps = {
  nombreUsuario: string;
  onCerrarSesion?: () => void;
  onDatosPersonales?: () => void;
  onCambiarContrasena?: () => void;
  onAcercaDe?: () => void;
};

export default function SettingsScreen({
  nombreUsuario,
  onCerrarSesion,
  onDatosPersonales,
  onCambiarContrasena,
  onAcercaDe,
}: SettingsScreenProps) {
  const [foto, setFoto] = useState<string | null>(() => {
    if (numControlCache !== null) {
      return fotosCache[numControlCache] ?? null;
    }

    return null;
  });

  const [numControl, setNumControl] = useState<number | null>(
    numControlCache
  );

  const [cargandoFoto, setCargandoFoto] = useState(false);

  // =========================================================
  // CARGAR DATOS DEL ESTUDIANTE
  // =========================================================

  useEffect(() => {
    cargarDatosEstudiante();
  }, []);

  const cargarDatosEstudiante = async () => {
    try {
      console.log("========================================");
      console.log("INICIANDO CARGA DE DATOS");
      console.log("========================================");

      const {
        data: { user },
        error: errorUsuario,
      } = await supabase.auth.getUser();

      if (errorUsuario) {
        console.log("ERROR OBTENIENDO USUARIO:", errorUsuario);
        return;
      }

      if (!user) {
        console.log("NO HAY USUARIO AUTENTICADO");
        return;
      }

      console.log("USUARIO AUTENTICADO:", user.id);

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

      if (!registro?.num_control) {
        console.log("NO SE ENCONTRÓ NÚMERO DE CONTROL");
        return;
      }

      const numeroControl = Number(registro.num_control);

      numControlCache = numeroControl;
      setNumControl(numeroControl);

      console.log("NÚMERO DE CONTROL:", numeroControl);

      const fotoGuardada = fotosCache[numeroControl];

      if (fotoGuardada) {
        setFoto(fotoGuardada);

        console.log("FOTO MOSTRADA DESDE CACHÉ");
      }

      const {
        data: estudiante,
        error: errorEstudiante,
      } = await supabase
        .from("tabla_estudiantes_autorizados")
        .select("foto")
        .eq("num_control", numeroControl)
        .maybeSingle();

      if (errorEstudiante) {
        console.log(
          "ERROR OBTENIENDO FOTO:",
          errorEstudiante
        );

        return;
      }

      if (estudiante?.foto?.trim()) {
        const urlGuardada = estudiante.foto.trim();

        const separador = urlGuardada.includes("?")
          ? "&"
          : "?";

        const urlParaMostrar =
          `${urlGuardada}${separador}t=${Date.now()}`;

        fotosCache[numeroControl] = urlParaMostrar;

        setFoto(urlParaMostrar);

        console.log("FOTO ACTUALIZADA DESDE SUPABASE");
      } else {
        console.log("EL ESTUDIANTE NO TIENE FOTO");

        if (!fotoGuardada) {
          setFoto(null);
        }
      }

      console.log("========================================");
      console.log("FIN DE CARGA DE DATOS");
      console.log("========================================");
    } catch (error) {
      console.log("ERROR CARGANDO DATOS:", error);
    }
  };

  // =========================================================
  // CAMBIAR FOTO
  // =========================================================

  const cambiarFoto = async () => {
    try {
      if (!numControl) {
        Alert.alert(
          "Error",
          "No se encontró el número de control del estudiante."
        );

        return;
      }

      setCargandoFoto(true);

      console.log("========================================");
      console.log("INICIANDO CAMBIO DE FOTO");
      console.log("NÚMERO DE CONTROL:", numControl);
      console.log("========================================");

      const permiso =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permiso.granted) {
        Alert.alert(
          "Permiso necesario",
          "Necesitamos permiso para acceder a tus fotos."
        );

        return;
      }

      const resultado =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });

      if (resultado.canceled) {
        return;
      }

      const imagen = resultado.assets?.[0];

      if (!imagen?.uri) {
        Alert.alert(
          "Error",
          "No se pudo obtener la fotografía seleccionada."
        );

        return;
      }

      console.log("IMAGEN SELECCIONADA:", imagen.uri);

      const imagenProcesada =
        await ImageManipulator.manipulateAsync(
          imagen.uri,
          [
            {
              resize: {
                width: 600,
              },
            },
          ],
          {
            compress: 0.8,
            format: ImageManipulator.SaveFormat.JPEG,
          }
        );

      console.log(
        "IMAGEN PROCESADA:",
        imagenProcesada.uri
      );

      const archivo = new File(imagenProcesada.uri);

      if (!archivo.exists) {
        throw new Error(
          "No se encontró la imagen JPEG procesada."
        );
      }

      const bytes = await archivo.bytes();

      console.log("JPEG LEÍDO CORRECTAMENTE");
      console.log("TAMAÑO DEL ARCHIVO:", bytes.length);

      const nombreArchivo = `${numControl}.jpg`;

      console.log(
        "ARCHIVO QUE SE SUBIRÁ:",
        nombreArchivo
      );

      const {
        error: errorStorage,
      } = await supabase.storage
        .from("fotos-estudiantes")
        .upload(
          nombreArchivo,
          bytes,
          {
            contentType: "image/jpeg",
            cacheControl: "3600",
            upsert: true,
          }
        );

      if (errorStorage) {
        console.log(
          "ERROR SUBIENDO FOTO:",
          errorStorage
        );

        Alert.alert(
          "Error",
          "No se pudo subir la fotografía."
        );

        return;
      }

      console.log("FOTO SUBIDA CORRECTAMENTE");

      const {
        data: urlData,
      } = supabase.storage
        .from("fotos-estudiantes")
        .getPublicUrl(nombreArchivo);

      if (!urlData?.publicUrl) {
        throw new Error(
          "No se pudo obtener la URL pública de la fotografía."
        );
      }

      const urlFoto = urlData.publicUrl;

      console.log("URL PÚBLICA:", urlFoto);

      const {
        error: errorActualizar,
      } = await supabase
        .from("tabla_estudiantes_autorizados")
        .update({
          foto: urlFoto,
        })
        .eq("num_control", numControl);

      if (errorActualizar) {
        console.log(
          "ERROR ACTUALIZANDO FOTO:",
          errorActualizar
        );

        Alert.alert(
          "Error",
          "La foto se subió, pero no se pudo actualizar el registro del estudiante."
        );

        return;
      }

      console.log("FOTO ACTUALIZADA EN TABLA");

      const nuevaFoto =
        `${urlFoto}?t=${Date.now()}`;

      fotosCache[numControl] = nuevaFoto;

      setFoto(nuevaFoto);

      console.log("FOTO ACTUALIZADA CORRECTAMENTE");

      Alert.alert(
        "Foto actualizada",
        "Tu fotografía se actualizó correctamente."
      );
    } catch (error) {
      console.log(
        "ERROR CAMBIANDO FOTO:",
        error
      );

      Alert.alert(
        "Error",
        "Ocurrió un problema al cambiar la fotografía."
      );
    } finally {
      setCargandoFoto(false);
    }
  };

  // =========================================================
  // INTERFAZ
  // =========================================================

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* TÍTULO */}

        <Text style={styles.title}>
          Configuración
        </Text>

        {/* PERFIL */}

        <View style={styles.profileContainer}>
          <TouchableOpacity
            style={styles.profileCircle}
            activeOpacity={0.8}
            onPress={cambiarFoto}
            disabled={cargandoFoto}
          >
            {foto ? (
              <Image
                key={foto}
                source={{
                  uri: foto,
                }}
                style={styles.profileImage}
                resizeMode="cover"
                onLoad={() => {
                  console.log(
                    "FOTO CARGADA CORRECTAMENTE"
                  );
                }}
                onError={(error) => {
                  console.log(
                    "ERROR MOSTRANDO FOTO:",
                    error.nativeEvent
                  );
                }}
              />
            ) : (
              <View style={styles.profilePlaceholder}>
                <Text style={styles.profileIcon}>
                  ⌂
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>
              {nombreUsuario || "Estudiante"}
            </Text>

            <Text style={styles.profileDescription}>
              Cuenta de estudiante
            </Text>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={cambiarFoto}
              disabled={cargandoFoto}
            >
              <Text style={styles.changePhotoText}>
                {cargandoFoto
                  ? "Actualizando foto..."
                  : "Cambiar foto"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* CUENTA */}

        <Text style={styles.sectionTitle}>
          Cuenta
        </Text>

        <View style={styles.optionsContainer}>
          {/* DATOS PERSONALES */}

          <TouchableOpacity
            style={styles.option}
            activeOpacity={0.7}
            onPress={onDatosPersonales}
          >
            <View style={styles.optionIconContainer}>
              <UserRound
                size={21}
                color="#5A092B"
                strokeWidth={2}
              />
            </View>

            <View style={styles.optionTextContainer}>
              <Text style={styles.optionTitle}>
                Datos personales
              </Text>

              <Text style={styles.optionDescription}>
                Consulta tus datos de estudiante
              </Text>
            </View>

            <Text style={styles.arrow}>
              ›
            </Text>
          </TouchableOpacity>

          {/* CAMBIAR CONTRASEÑA */}

          <TouchableOpacity
            style={styles.option}
            activeOpacity={0.7}
            onPress={onCambiarContrasena}
          >
            <View style={styles.optionIconContainer}>
              <LockKeyhole
                size={21}
                color="#5A092B"
                strokeWidth={2}
              />
            </View>

            <View style={styles.optionTextContainer}>
              <Text style={styles.optionTitle}>
                Cambiar contraseña
              </Text>

              <Text style={styles.optionDescription}>
                Actualiza la contraseña de tu cuenta
              </Text>
            </View>

            <Text style={styles.arrow}>
              ›
            </Text>
          </TouchableOpacity>
        </View>

        {/* INFORMACIÓN */}

        <Text style={styles.sectionTitle}>
          Información
        </Text>

        <View style={styles.optionsContainer}>
          {/* ACERCA DE */}

          <TouchableOpacity
            style={styles.option}
            activeOpacity={0.7}
            onPress={onAcercaDe}
          >
            <View style={styles.optionIconContainer}>
              <Info
                size={21}
                color="#5A092B"
                strokeWidth={2}
              />
            </View>

            <View style={styles.optionTextContainer}>
              <Text style={styles.optionTitle}>
                Acerca de la aplicación
              </Text>

              <Text style={styles.optionDescription}>
                Información de ProyectoSicopat
              </Text>
            </View>

            <Text style={styles.arrow}>
              ›
            </Text>
          </TouchableOpacity>
        </View>

        {/* CERRAR SESIÓN */}

        <TouchableOpacity
          style={styles.logoutButton}
          activeOpacity={0.8}
          onPress={() => {
            if (onCerrarSesion) {
              onCerrarSesion();
            } else {
              console.log(
                "Cerrar sesión todavía no conectado"
              );
            }
          }}
        >
          <Text style={styles.logoutText}>
            Cerrar sesión
          </Text>
        </TouchableOpacity>

        {/* VERSIÓN */}

        <Text style={styles.version}>
          Versión 1.0.0
        </Text>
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

  title: {
    fontSize: 25,
    fontWeight: "800",
    color: "#5A092B",
    marginBottom: 22,
  },

  profileContainer: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    paddingVertical: 19,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 28,
    elevation: 2,
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },

  profileCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: "#F3E8ED",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
    overflow: "hidden",
  },

  profileImage: {
    width: "100%",
    height: "100%",
  },

  profilePlaceholder: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },

  profileIcon: {
    fontSize: 29,
    color: "#5A092B",
  },

  profileInfo: {
    flex: 1,
  },

  profileName: {
    fontSize: 17,
    fontWeight: "800",
    color: "#171717",
    marginBottom: 5,
  },

  profileDescription: {
    fontSize: 12,
    color: "#777777",
    marginBottom: 5,
  },

  changePhotoText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#5A092B",
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#171717",
    marginBottom: 9,
    marginLeft: 3,
  },

  optionsContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    marginBottom: 24,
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

  option: {
    minHeight: 70,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 17,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },

  optionIconContainer: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F3E8ED",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },

  optionIcon: {
    fontSize: 12,
    color: "#5A092B",
  },

  optionTextContainer: {
    flex: 1,
  },

  optionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#222222",
    marginBottom: 3,
  },

  optionDescription: {
    fontSize: 11.5,
    color: "#888888",
  },

  arrow: {
    fontSize: 28,
    fontWeight: "300",
    color: "#999999",
    marginLeft: 8,
  },

  logoutButton: {
    width: "100%",
    height: 50,
    backgroundColor: "#5A092B",
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },

  logoutText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },

  version: {
    color: "#999999",
    fontSize: 11,
    textAlign: "center",
    marginTop: 18,
  },
});