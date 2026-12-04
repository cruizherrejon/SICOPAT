import { useState } from "react";
import { supabase } from "../lib/supabase";

interface LoginScreenProps {
  onLogin: (usuario: string) => void;
}

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const [usuario, setUsuario] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);

  const iniciarSesion = async () => {
    setMensaje("");

    if (!usuario.trim() || !contrasena) {
      setMensaje("Ingresa usuario y contraseña.");
      return;
    }

    setCargando(true);

    try {
      // Buscar usuario de Ventanilla
      const { data, error } = await supabase
        .from("tabla_usuarios_ventanilla")
        .select("usuario, correo, nombre, activo")
        .eq("usuario", usuario.trim())
        .maybeSingle();

      if (error) {
        console.error("Error al buscar usuario:", error);
        setMensaje("No se pudo verificar el usuario.");
        return;
      }

      if (!data) {
        setMensaje("Usuario o contraseña incorrectos.");
        return;
      }

      if (!data.activo) {
        setMensaje("Este usuario está inactivo.");
        return;
      }

      // Validar contraseña mediante Supabase Auth
      const { error: authError } =
        await supabase.auth.signInWithPassword({
          email: data.correo,
          password: contrasena,
        });

      if (authError) {
        console.error("Error de autenticación:", authError);
        setMensaje("Usuario o contraseña incorrectos.");
        return;
      }

      onLogin(data.usuario);
    } catch (error) {
      console.error(error);
      setMensaje("Ocurrió un error al iniciar sesión.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="login-screen">
      <div className="login-box">

        <img
          src="/src/assets/utmlogo.png"
          alt="Logo UT"
          className="login-logo"
        />

        <h1>Ventanilla</h1>

        <p>Universidad Tecnológica de Matamoros</p>

        <div className="login-fields">

          <label>Usuario</label>

          <input
            type="text"
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
            placeholder="Usuario"
          />

          <label>Contraseña</label>

          <input
            type="password"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            placeholder="Contraseña"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                iniciarSesion();
              }
            }}
          />

          {mensaje && (
            <span className="login-error">
              {mensaje}
            </span>
          )}

          <button
            type="button"
            onClick={iniciarSesion}
            disabled={cargando}
          >
            {cargando ? "Iniciando..." : "Iniciar sesión"}
          </button>

        </div>
      </div>
    </div>
  );
}