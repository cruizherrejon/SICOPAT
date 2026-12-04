import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";

type Venta = {
  id: number;
  folio: number;
  num_control: number;
  fecha: string;
  hora: string;
  monto: number;
  turno: string | null;
};

const normalizarTurno = (
  valor: string | null
): "Matutino" | "Vespertino" | null => {
  if (!valor) return null;

  const t = String(valor)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // quita acentos
    .toLowerCase()
    .trim();

  if (t.startsWith("mat") || t.startsWith("man") || t === "m") {
    return "Matutino";
  }

  if (t.startsWith("ves") || t.startsWith("tar") || t === "v") {
    return "Vespertino";
  }

  return null;
};

export default function ReportesScreen() {
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [loading, setLoading] = useState(true);

  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");

  // =========================
  // CARGAR RECARGAS
  // =========================

  useEffect(() => {
    cargarVentas();
  }, []);

  const cargarVentas = async () => {
    setLoading(true);

    try {
      // ==========================================
      // 1. CARGAR LAS RECARGAS
      // ==========================================

      const { data: recargas, error: errorRecargas } =
        await supabase
          .from("tabla_recargas")
          .select(`
            id,
            folio,
            num_control,
            fecha,
            hora,
            monto,
            saldo_final
          `)
          .order("id", { ascending: true });

      if (errorRecargas) {
        console.error(
          "ERROR AL CARGAR RECARGAS:",
          errorRecargas
        );

        setVentas([]);
        setLoading(false);
        return;
      }

      if (!recargas || recargas.length === 0) {
        setVentas([]);
        setLoading(false);
        return;
      }

      // ==========================================
      // 2. OBTENER MATRÍCULAS
      // ==========================================

      const numerosControl = [
        ...new Set(
          recargas.map(
            (recarga: any) =>
              Number(recarga.num_control)
          )
        ),
      ];

      // ==========================================
      // 3. OBTENER EL TURNO DE CADA ALUMNO
      // ==========================================

      const { data: estudiantes, error: errorEstudiantes } =
        await supabase
          .from("tabla_estudiantes_autorizados")
          .select(`
            num_control,
            turno
          `)
          .in("num_control", numerosControl);

      if (errorEstudiantes) {
        console.error(
          "ERROR AL CARGAR TURNOS:",
          errorEstudiantes
        );
      }

      // ==========================================
      // 4. CREAR MAPA DE TURNOS
      // ==========================================

      const mapaTurnos = new Map<
        number,
        string | null
      >();

      (estudiantes || []).forEach(
        (estudiante: any) => {
          mapaTurnos.set(
            Number(estudiante.num_control),
            estudiante.turno || null
          );
        }
      );

      console.log(
  "TURNOS EN BD:",
  [...new Set((estudiantes || []).map((e: any) => e.turno))]
);

      // ==========================================
      // 5. UNIR RECARGAS + TURNO
      // ==========================================

      const datos: Venta[] = recargas.map(
        (item: any) => ({
          id: Number(item.id),
          folio: Number(item.folio),
          num_control: Number(item.num_control),
          fecha: item.fecha,
          hora: item.hora,
          monto: Number(item.monto) || 0,
          turno:
            mapaTurnos.get(
              Number(item.num_control)
            ) || null,
        })
      );

      setVentas(datos);
    } catch (error) {
      console.error(
        "ERROR GENERAL EN REPORTES:",
        error
      );

      setVentas([]);
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // FILTRO POR FECHA
  // =========================

  const ventasFiltradas = useMemo(() => {
    return ventas.filter((venta) => {
      // La tabla ya guarda la fecha
      // directamente como YYYY-MM-DD.
      const fecha = venta.fecha;

      if (
        fechaInicio &&
        fecha < fechaInicio
      ) {
        return false;
      }

      if (
        fechaFin &&
        fecha > fechaFin
      ) {
        return false;
      }

      return true;
    });
  }, [
    ventas,
    fechaInicio,
    fechaFin,
  ]);

  // =========================
  // TOTAL DE RECARGAS
  // =========================

  const totalVentas =
    ventasFiltradas.length;

  // =========================
  // INGRESOS TOTALES
  // =========================

  const totalIngresos =
    ventasFiltradas.reduce(
      (total, venta) =>
        total + venta.monto,
      0
    );

  // =========================
  // RECARGAS POR TURNO
  // =========================

  const turnos = useMemo(() => {
    let Matutino = 0;
    let Vespertino = 0;

    ventasFiltradas.forEach((venta) => {
  const turno = normalizarTurno(venta.turno);

  if (turno === "Matutino") {
    Matutino++;
  } else if (turno === "Vespertino") {
    Vespertino++;
  }
});

    return [
      {
        turno: "Matutino",
        ventas: Matutino,
      },
      {
        turno: "Vespertino",
        ventas: Vespertino,
      },
    ];
  }, [ventasFiltradas]);

  // =========================
  // RECARGAS POR HORA
  // =========================

  const ventasPorHora = useMemo(() => {
    const horas: Record<
      number,
      number
    > = {};

    // Horario mostrado:
    // 06:00 a 21:00

    for (let i = 6; i <= 21; i++) {
      horas[i] = 0;
    }

    ventasFiltradas.forEach(
      (venta) => {
        if (!venta.hora) {
          return;
        }

        const hora = Number(
          String(venta.hora)
            .split(":")[0]
        );

        if (
          horas[hora] !== undefined
        ) {
          horas[hora]++;
        }
      }
    );

    return Object.entries(
      horas
    ).map(
      ([hora, cantidad]) => ({
        hora: `${hora.padStart(
          2,
          "0"
        )}:00`,
        ventas: cantidad,
      })
    );
  }, [ventasFiltradas]);

  // =========================
  // INGRESOS POR HORA
  // =========================

  const ingresosPorHora =
    useMemo(() => {
      const horas: Record<
        number,
        number
      > = {};

      for (let i = 6; i <= 21; i++) {
        horas[i] = 0;
      }

      ventasFiltradas.forEach(
        (venta) => {
          if (!venta.hora) {
            return;
          }

          const hora = Number(
            String(venta.hora)
              .split(":")[0]
          );

          if (
            horas[hora] !== undefined
          ) {
            horas[hora] +=
              venta.monto;
          }
        }
      );

      return Object.entries(
        horas
      ).map(
        ([hora, ingresos]) => ({
          hora: `${hora.padStart(
            2,
            "0"
          )}:00`,
          ingresos,
        })
      );
    }, [ventasFiltradas]);

  // =========================
  // INGRESOS POR DÍA
  // =========================

  const ingresosPorDia =
    useMemo(() => {
      const dias: Record<
        string,
        number
      > = {};

      ventasFiltradas.forEach(
        (venta) => {
          const dia =
            venta.fecha;

          if (!dias[dia]) {
            dias[dia] = 0;
          }

          dias[dia] +=
            venta.monto;
        }
      );

      return Object.entries(
        dias
      )
        .sort(
          ([fechaA], [fechaB]) =>
            fechaA.localeCompare(
              fechaB
            )
        )
        .map(
          ([dia, ingresos]) => ({
            dia,
            ingresos,
          })
        );
    }, [ventasFiltradas]);

  // =========================
  // HORA PICO
  // =========================

  const horaPico = useMemo(() => {
    if (
      ventasPorHora.length === 0
    ) {
      return "—";
    }

    const mayor =
      [...ventasPorHora].sort(
        (a, b) =>
          b.ventas - a.ventas
      )[0];

    return mayor.ventas > 0
      ? mayor.hora
      : "—";
  }, [ventasPorHora]);

  // =========================
  // TURNO MÁS VENDIDO
  // =========================

  const turnoMasVendido =
    useMemo(() => {
      if (
        turnos[0].ventas === 0 &&
        turnos[1].ventas === 0
      ) {
        return "—";
      }

      return turnos[0].ventas >=
        turnos[1].ventas
        ? "Matutino"
        : "Vespertino";
    }, [turnos]);

  // =========================
  // HORA CON MÁS INGRESOS
  // =========================

  const horaConMasIngresos =
    useMemo(() => {
      if (
        ingresosPorHora.length ===
        0
      ) {
        return "—";
      }

      const mayor =
        [
          ...ingresosPorHora,
        ].sort(
          (a, b) =>
            b.ingresos -
            a.ingresos
        )[0];

      return mayor.ingresos > 0
        ? mayor.hora
        : "—";
    }, [ingresosPorHora]);

  // =========================
  // CARGANDO
  // =========================

  if (loading) {
    return (
      <div className="reportes-loading">
        Cargando reportes...
      </div>
    );
  }

  // =========================
  // INTERFAZ
  // =========================

  return (
    <div className="reportes-page">

      {/* HEADER */}

      <div className="reportes-header">

        <div>
          <h1>
            Reportes
          </h1>

          <p>
            Analiza las ventas y movimientos del transporte.
          </p>
        </div>

        <div className="reportes-filtros">

          <div>
            <label>
              Desde
            </label>

            <input
              type="date"
              value={fechaInicio}
              onChange={(e) =>
                setFechaInicio(
                  e.target.value
                )
              }
            />
          </div>

          <div>
            <label>
              Hasta
            </label>

            <input
              type="date"
              value={fechaFin}
              onChange={(e) =>
                setFechaFin(
                  e.target.value
                )
              }
            />
          </div>

          <button
            onClick={() => {
              setFechaInicio("");
              setFechaFin("");
            }}
          >
            Limpiar
          </button>

        </div>

      </div>

      {/* RESUMEN */}

      <div className="reportes-resumen">

        <div className="reporte-stat">

          <span>
            Total de recargas
          </span>

          <strong>
            {totalVentas}
          </strong>

        </div>

        <div className="reporte-stat">

          <span>
            Ingresos del periodo
          </span>

          <strong>
            $
            {totalIngresos.toFixed(
              2
            )}
          </strong>

        </div>

        <div className="reporte-stat">

          <span>
            Turno con más recargas
          </span>

          <strong>
            {turnoMasVendido}
          </strong>

        </div>

        <div className="reporte-stat">

          <span>
            Hora pico
          </span>

          <strong>
            {horaPico}
          </strong>

        </div>

        <div className="reporte-stat">

          <span>
            Mayor ingreso por hora
          </span>

          <strong>
            {horaConMasIngresos}
          </strong>

        </div>

      </div>

      {/* GRÁFICAS */}

      <div className="reportes-grid">

        {/* RECARGAS POR TURNO */}

        <section className="reporte-card">

          <h2>
            Recargas por turno
          </h2>

          <p>
            Comparación entre horario matutino y vespertino.
          </p>

          <div className="grafica">

            <ResponsiveContainer
              width="100%"
              height="100%"
            >

              <BarChart
                data={turnos}
              >

                <CartesianGrid
                  strokeDasharray="3 3"
                />

                <XAxis
                  dataKey="turno"
                />

                <YAxis
                  allowDecimals={
                    false
                  }
                />

                <Tooltip />

                <Bar
                  dataKey="ventas"
                  fill="#5a092b"
                  radius={[
                    8,
                    8,
                    0,
                    0,
                  ]}
                />

              </BarChart>

            </ResponsiveContainer>

          </div>

        </section>

        {/* RECARGAS POR HORA */}

        <section className="reporte-card">

          <h2>
            Recargas por hora
          </h2>

          <p>
            Identifica las horas con mayor cantidad de recargas.
          </p>

          <div className="grafica">

            <ResponsiveContainer
              width="100%"
              height="100%"
            >

              <LineChart
                data={
                  ventasPorHora
                }
              >

                <CartesianGrid
                  strokeDasharray="3 3"
                />

                <XAxis
                  dataKey="hora"
                />

                <YAxis
                  allowDecimals={
                    false
                  }
                />

                <Tooltip />

                <Line
                  type="monotone"
                  dataKey="ventas"
                  stroke="#5a092b"
                  strokeWidth={3}
                  dot
                />

              </LineChart>

            </ResponsiveContainer>

          </div>

        </section>

        {/* INGRESOS POR HORA */}

        <section className="reporte-card">

          <h2>
            Ingresos por hora
          </h2>

          <p>
            Muestra cuánto dinero se recibió en cada hora.
          </p>

          <div className="grafica">

            <ResponsiveContainer
              width="100%"
              height="100%"
            >

              <BarChart
                data={
                  ingresosPorHora
                }
              >

                <CartesianGrid
                  strokeDasharray="3 3"
                />

                <XAxis
                  dataKey="hora"
                />

                <YAxis />

                <Tooltip
                  formatter={(
                    value
                  ) =>
                    `$${Number(
                      value
                    ).toFixed(
                      2
                    )}`
                  }
                />

                <Bar
                  dataKey="ingresos"
                  fill="#5a092b"
                  radius={[
                    8,
                    8,
                    0,
                    0,
                  ]}
                />

              </BarChart>

            </ResponsiveContainer>

          </div>

        </section>

        {/* INGRESOS POR DÍA */}

        <section className="reporte-card">

          <h2>
            Ingresos por día
          </h2>

          <p>
            Dinero recibido durante cada día del periodo seleccionado.
          </p>

          <div className="grafica">

            <ResponsiveContainer
              width="100%"
              height="100%"
            >

              <LineChart
                data={
                  ingresosPorDia
                }
              >

                <CartesianGrid
                  strokeDasharray="3 3"
                />

                <XAxis
                  dataKey="dia"
                />

                <YAxis />

                <Tooltip
                  formatter={(
                    value
                  ) =>
                    `$${Number(
                      value
                    ).toFixed(
                      2
                    )}`
                  }
                />

                <Line
                  type="monotone"
                  dataKey="ingresos"
                  stroke="#5a092b"
                  strokeWidth={3}
                  dot
                />

              </LineChart>

            </ResponsiveContainer>

          </div>

        </section>

      </div>

    </div>
  );
}