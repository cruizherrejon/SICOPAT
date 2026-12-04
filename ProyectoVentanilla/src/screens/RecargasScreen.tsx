import { Search, UserCircle } from "lucide-react";
import { useState } from "react";
import { supabase } from "../lib/supabase";

type Student = {
  id: number;
  nombre: string | null;
  num_control: number;
  saldo: number;
  estatus: string | null;
  foto: string | null;
  grupo: string | null;
  carrera: string | null;
  turno: string | null;
};

type Movement = {
  id: number;
  folio: number;
  fecha: string | null;
  hora: string | null;
  monto: number;
  saldoFinal: number;
};

type ResultModal = {
  visible: boolean;
  success: boolean;
  title: string;
  message: string;
};

export default function RecargasScreen() {
  const [control, setControl] = useState("");
  const [amount, setAmount] = useState("");
  const [received, setReceived] = useState("");

  const [student, setStudent] = useState<Student | null>(null);
  const [movements, setMovements] = useState<Movement[]>([]);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [resultModal, setResultModal] =
    useState<ResultModal>({
      visible: false,
      success: false,
      title: "",
      message: "",
    });

  // =====================================================
  // MOSTRAR RESULTADO DE LA RECARGA
  // =====================================================

  const showResultModal = (
    success: boolean,
    title: string,
    modalMessage: string
  ) => {
    setResultModal({
      visible: true,
      success,
      title,
      message: modalMessage,
    });
  };

  // =====================================================
  // LIMPIAR DATOS DESPUÉS DE ACEPTAR
  // =====================================================

  const clearRechargeForm = () => {
    setControl("");
    setAmount("");
    setReceived("");
    setStudent(null);
    setMovements([]);
    setMessage("");

    setResultModal({
      visible: false,
      success: false,
      title: "",
      message: "",
    });
  };

  // =====================================================
  // BUSCAR HISTORIAL DE RECARGAS
  // =====================================================

  const loadRechargeHistory = async (numControl: number) => {
    const { data: rechargeData, error: rechargeError } =
      await supabase
        .from("tabla_recargas")
        .select(
          "id, folio, num_control, fecha, hora, monto, saldo_final"
        )
        .eq("num_control", numControl)
        .order("id", { ascending: false });

    if (rechargeError) {
      console.error(
        "ERROR AL BUSCAR HISTORIAL DE RECARGAS:",
        rechargeError
      );

      setMovements([]);
      return;
    }

    if (!rechargeData) {
      setMovements([]);
      return;
    }

    const history: Movement[] = rechargeData.map((item) => ({
      id: Number(item.id),
      folio: Number(item.folio),
      fecha: item.fecha,
      hora: item.hora,
      monto: Number(item.monto) || 0,
      saldoFinal: Number(item.saldo_final) || 0,
    }));

    setMovements(history);
  };

  // =====================================================
  // BUSCAR ALUMNO
  // =====================================================

  const searchStudent = async () => {
    if (!control.trim()) {
      setMessage("Ingresa una matrícula.");
      return;
    }

    const numControl = Number(control);

    if (Number.isNaN(numControl)) {
      setMessage("La matrícula debe ser numérica.");
      return;
    }

    setLoading(true);
    setMessage("");
    setStudent(null);
    setMovements([]);

    try {
      // =================================================
      // 1. BUSCAR DATOS DEL ALUMNO
      // =================================================

      const { data: studentData, error: studentError } =
        await supabase
          .from("tabla_estudiantes_autorizados")
          .select(
            "id, nombre, num_control, correo, carrera, grupo, turno, foto"
          )
          .eq("num_control", numControl)
          .maybeSingle();

      if (studentError) {
        console.error(
          "ERROR AL BUSCAR ALUMNO:",
          studentError
        );

        setMessage(
          `Error al buscar alumno: ${studentError.message}`
        );

        setLoading(false);
        return;
      }

      if (!studentData) {
        setMessage(
          "No se encontró ningún alumno con esa matrícula."
        );

        setLoading(false);
        return;
      }

      // =================================================
      // 2. BUSCAR SALDO
      // =================================================

      const { data: balanceData, error: balanceError } =
        await supabase
          .from("tabla_saldos")
          .select("id, num_control, saldo, actualizado_en")
          .eq("num_control", numControl)
          .maybeSingle();

      if (balanceError) {
        console.error(
          "ERROR AL BUSCAR SALDO:",
          balanceError
        );

        setMessage(
          `Alumno encontrado, pero no se pudo consultar el saldo: ${balanceError.message}`
        );

        setLoading(false);
        return;
      }

      const saldo = Number(balanceData?.saldo) || 0;

      // =================================================
      // 3. CREAR OBJETO DEL ALUMNO
      // =================================================

      const student: Student = {
        id: studentData.id,
        nombre: studentData.nombre,
        num_control: studentData.num_control,
        saldo,
        estatus: "activo",
        foto: studentData.foto,
        grupo: studentData.grupo,
        carrera: studentData.carrera,
        turno: studentData.turno,
      };

      setStudent(student);

      // =================================================
      // 4. BUSCAR HISTORIAL DE RECARGAS
      // =================================================

      await loadRechargeHistory(numControl);

      setMessage("");
    } catch (error) {
      console.error(
        "ERROR GENERAL AL BUSCAR:",
        error
      );

      setMessage(
        "Ocurrió un error al consultar la información."
      );
    }

    setLoading(false);
  };

  // =====================================================
  // REALIZAR RECARGA
  // =====================================================

  const makeRecharge = async () => {
    if (!student) {
      setMessage("Primero busca un alumno.");
      return;
    }

    const recharge = Number(amount);

    if (!Number.isFinite(recharge) || recharge <= 0) {
      setMessage("Ingresa un monto de recarga válido.");
      return;
    }

    const receivedAmount = Number(received);

    if (
      received.trim() !== "" &&
      (!Number.isFinite(receivedAmount) ||
        receivedAmount < recharge)
    ) {
      setMessage(
        "El monto recibido no puede ser menor que la recarga."
      );
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      // =================================================
      // 1. CONSULTAR SALDO REAL
      // =================================================

      const {
        data: currentBalanceData,
        error: currentBalanceError,
      } = await supabase
        .from("tabla_saldos")
        .select("id, num_control, saldo")
        .eq("num_control", student.num_control)
        .maybeSingle();

      if (currentBalanceError) {
        console.error(
          "ERROR AL CONSULTAR SALDO ACTUAL:",
          currentBalanceError
        );

        setLoading(false);

        showResultModal(
          false,
          "Hubo un fallo en la recarga",
          "No se pudo consultar el saldo actual del alumno."
        );

        return;
      }

      const currentBalance =
        Number(currentBalanceData?.saldo) || 0;

      const newBalance =
        currentBalance + recharge;

      let saldoConfirmado = newBalance;

      // =================================================
      // 2. ACTUALIZAR O CREAR SALDO
      // =================================================

      if (currentBalanceData) {
        const {
          data: updatedBalance,
          error: updateError,
        } = await supabase
          .from("tabla_saldos")
          .update({
            saldo: newBalance,
            actualizado_en: new Date().toISOString(),
          })
          .eq("num_control", student.num_control)
          .select(
            "id, num_control, saldo, actualizado_en"
          )
          .maybeSingle();

        if (updateError) {
          console.error(
            "ERROR AL ACTUALIZAR SALDO:",
            updateError
          );

          setLoading(false);

          showResultModal(
            false,
            "Hubo un fallo en la recarga",
            "No se pudo actualizar el saldo del alumno."
          );

          return;
        }

        if (!updatedBalance) {
          setLoading(false);

          showResultModal(
            false,
            "Hubo un fallo en la recarga",
            "No se pudo confirmar la actualización del saldo."
          );

          return;
        }

        saldoConfirmado =
          Number(updatedBalance.saldo) || newBalance;
      } else {
        const {
          data: insertedBalance,
          error: insertError,
        } = await supabase
          .from("tabla_saldos")
          .insert({
            num_control: student.num_control,
            saldo: recharge,
            actualizado_en: new Date().toISOString(),
          })
          .select(
            "id, num_control, saldo, actualizado_en"
          )
          .maybeSingle();

        if (insertError) {
          console.error(
            "ERROR AL CREAR SALDO:",
            insertError
          );

          setLoading(false);

          showResultModal(
            false,
            "Hubo un fallo en la recarga",
            "No se pudo crear el saldo del alumno."
          );

          return;
        }

        if (!insertedBalance) {
          setLoading(false);

          showResultModal(
            false,
            "Hubo un fallo en la recarga",
            "No se pudo confirmar la creación del saldo."
          );

          return;
        }

        saldoConfirmado =
          Number(insertedBalance.saldo) || recharge;
      }

      // =================================================
      // 3. REGISTRAR RECARGA EN tabla_recargas
      // =================================================

      const now = new Date();

      const fecha = now.toLocaleDateString("en-CA");

      const hora = now.toTimeString().slice(0, 8);

      const {
        data: rechargeRecord,
        error: rechargeInsertError,
      } = await supabase
        .from("tabla_recargas")
        .insert({
          num_control: student.num_control,
          fecha,
          hora,
          monto: recharge,
          saldo_final: saldoConfirmado,
        })
        .select(
          "id, folio, num_control, fecha, hora, monto, saldo_final"
        )
        .single();

      if (rechargeInsertError) {
        console.error(
          "ERROR AL REGISTRAR RECARGA:",
          rechargeInsertError
        );

        /*
         * IMPORTANTE:
         * En este punto tabla_saldos ya fue actualizada.
         * No mostramos "recarga exitosa" porque el historial
         * no pudo guardarse correctamente.
         */
        setStudent({
          ...student,
          saldo: saldoConfirmado,
        });

        setLoading(false);

        showResultModal(
          false,
          "Hubo un fallo en la recarga",
          "El saldo fue actualizado, pero no se pudo guardar el historial de la recarga."
        );

        return;
      }

      // =================================================
      // 4. ACTUALIZAR PANTALLA
      // =================================================

      setStudent({
        ...student,
        saldo: saldoConfirmado,
      });

      if (rechargeRecord) {
        const newMovement: Movement = {
          id: Number(rechargeRecord.id),
          folio: Number(rechargeRecord.folio),
          fecha: rechargeRecord.fecha,
          hora: rechargeRecord.hora,
          monto:
            Number(rechargeRecord.monto) ||
            recharge,
          saldoFinal:
            Number(rechargeRecord.saldo_final) ||
            saldoConfirmado,
        };

        setMovements((previous) => [
          newMovement,
          ...previous,
        ]);
      } else {
        await loadRechargeHistory(
          student.num_control
        );
      }

      setLoading(false);

      // =================================================
      // 5. MOSTRAR CONFIRMACIÓN
      // =================================================

      showResultModal(
        true,
        "Recarga exitosa",
        `La recarga de $${recharge.toFixed(
          2
        )} se realizó correctamente.`
      );
    } catch (error) {
      console.error(
        "ERROR GENERAL EN RECARGA:",
        error
      );

      setLoading(false);

      showResultModal(
        false,
        "Hubo un fallo en la recarga",
        "Ocurrió un error inesperado y la recarga no pudo completarse correctamente."
      );
    }
  };

  // =====================================================
  // CÁLCULOS
  // =====================================================

  const rechargeAmount = Number(amount) || 0;

  const receivedAmount = Number(received) || 0;

  const currentBalance = Number(student?.saldo) || 0;

  const newBalance =
    currentBalance + rechargeAmount;

  const change =
    receivedAmount - rechargeAmount;

  // =====================================================
  // INTERFAZ
  // =====================================================

  return (
    <div className="recargas-page">

      {/* =================================================
          BUSCAR ALUMNO
      ================================================= */}

      <section className="search-card card">

        <h2>Matrícula del alumno</h2>

        <div className="search-row">

          <input
            type="text"
            placeholder="Ej. 20260001"
            value={control}
            onChange={(e) =>
              setControl(e.target.value)
            }
          />

          <button
            className="search-button"
            onClick={searchStudent}
            disabled={loading}
          >
            <Search size={18} />

            {loading
              ? "Buscando..."
              : "Buscar"}
          </button>

        </div>

        {message && (
          <p
            style={{
              marginTop: "8px",
              color: "#5a092b",
              fontSize: "12px",
            }}
          >
            {message}
          </p>
        )}

      </section>

      {/* =================================================
          RECARGA
      ================================================= */}

      <section className="recharge-card card">

        <h2>Recarga</h2>

        <label>
          Monto a recargar:
        </label>

        <input
          type="number"
          placeholder="Ej. $100"
          value={amount}
          onChange={(e) =>
            setAmount(e.target.value)
          }
        />

        <label>
          Monto recibido:
        </label>

        <input
          type="number"
          placeholder="Ej. $100"
          value={received}
          onChange={(e) =>
            setReceived(e.target.value)
          }
        />

        <div className="recharge-summary">

          <div>
            <span>
              Saldo actual
            </span>

            <strong>
              $
              {currentBalance.toFixed(2)}
            </strong>
          </div>

          <div>
            <span>
              Recarga
            </span>

            <strong>
              $
              {rechargeAmount.toFixed(2)}
            </strong>
          </div>

          <div className="summary-line">

            <span>
              Nuevo saldo
            </span>

            <strong>
              $
              {newBalance.toFixed(2)}
            </strong>

          </div>

          <div className="change-row">

            <span>
              Cambio a entregar
            </span>

            <strong>
              $
              {change > 0
                ? change.toFixed(2)
                : "0.00"}
            </strong>

          </div>

        </div>

        <button
          className="recharge-button"
          onClick={makeRecharge}
          disabled={loading || !student}
        >
          {loading
            ? "Procesando..."
            : "Realizar recarga"}
        </button>

      </section>

      {/* =================================================
          INFORMACIÓN DEL ALUMNO
      ================================================= */}

      <section className="student-card card">

        <div className="student-icon">

          {student?.foto ? (
            <img
              src={student.foto}
              alt={`Foto de ${student.nombre}`}
            />
          ) : (
            <UserCircle
              size={200}
              strokeWidth={0.5}
            />
          )}

        </div>

        <h2>
          {student?.nombre ||
            "Nombre del alumno"}
        </h2>

        <span className="student-control">

          {student
            ? `Matrícula: ${student.num_control}`
            : "Matrícula"}

        </span>

        <span className="student-status">

          Estado:{" "}
          {student?.estatus
            ? student.estatus
            : "Activo"}

        </span>

        <div className="student-balance">

          <span>
            Saldo actual
          </span>

          <strong>
            $
            {currentBalance.toFixed(2)}
          </strong>

        </div>

        <div className="student-data">

          <div>

            <span>
              Grupo
            </span>

            <strong>
              {student?.grupo || "—"}
            </strong>

          </div>

          <div>

            <span>
              Carrera
            </span>

            <strong>
              {student?.carrera || "—"}
            </strong>

          </div>

          <div>

            <span>
              Turno
            </span>

            <strong>
              {student?.turno || "—"}
            </strong>

          </div>

        </div>

      </section>

      {/* =================================================
          HISTORIAL DE RECARGAS
      ================================================= */}

      <section className="history-card card">

        <h2>
          Historial del alumno
        </h2>

        <div className="history-header">

          <span>
            Folio
          </span>

          <span>
            Fecha
          </span>

          <span>
            Hora
          </span>

          <span>
            Monto
          </span>

          <span>
            Saldo final
          </span>

        </div>

        {movements.map(
          (movement) => {

            return (
              <div
                className="history-row"
                key={movement.id}
              >

                <span>
                  {movement.folio}
                </span>

                <span>
                  {movement.fecha || "—"}
                </span>

                <span>
                  {movement.hora
                    ? movement.hora.slice(0, 5)
                    : "—"}
                </span>

                <span>
                  $
                  {movement.monto.toFixed(
                    2
                  )}
                </span>

                <span>
                  $
                  {movement.saldoFinal.toFixed(
                    2
                  )}
                </span>

              </div>
            );
          }
        )}

        {student &&
          movements.length === 0 && (
            <div
              style={{
                paddingTop: "12px",
                fontSize: "12px",
                color: "#777",
              }}
            >
              Este alumno todavía no
              tiene recargas.
            </div>
          )}

      </section>

      {/* =================================================
          MODAL DE RESULTADO
      ================================================= */}

      {resultModal.visible && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
          }}
        >
          <div
            style={{
              width: "min(420px, 90%)",
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              padding: "28px",
              textAlign: "center",
              boxShadow:
                "0 10px 30px rgba(0, 0, 0, 0.2)",
            }}
          >
            <div
              style={{
                width: "54px",
                height: "54px",
                margin: "0 auto 16px",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: resultModal.success
                  ? "#e8f5e9"
                  : "#ffebee",
                color: resultModal.success
                  ? "#2e7d32"
                  : "#c62828",
                fontSize: "28px",
                fontWeight: 700,
              }}
            >
              {resultModal.success
                ? "✓"
                : "!"}
            </div>

            <h2
              style={{
                margin: "0 0 10px",
                color: "#5a092b",
                fontSize: "22px",
              }}
            >
              {resultModal.title}
            </h2>

            <p
              style={{
                margin: "0 0 24px",
                color: "#555",
                fontSize: "14px",
                lineHeight: 1.5,
              }}
            >
              {resultModal.message}
            </p>

            <button
              onClick={clearRechargeForm}
              style={{
                width: "100%",
                border: "none",
                borderRadius: "8px",
                padding: "12px 20px",
                backgroundColor: "#5a092b",
                color: "#ffffff",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Aceptar
            </button>
          </div>
        </div>
      )}

    </div>
  );
}