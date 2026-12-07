-- Paquete PL/SQL con la lógica financiera: sistema de amortización francés (cuota fija).
CREATE OR REPLACE PACKAGE pkg_prestamos AS

    -- Cuota mensual fija: P * i / (1 - (1 + i)^-n)
    FUNCTION f_cuota_mensual (
        p_monto        IN NUMBER,
        p_tasa_mensual IN NUMBER,
        p_plazo        IN NUMBER
    ) RETURN NUMBER;

    -- Genera el plan de pagos del préstamo, actualiza cuota/intereses y lo deja ACTIVO.
    PROCEDURE p_generar_amortizacion (
        p_prestamo_id     IN  NUMBER,
        p_total_intereses OUT NUMBER
    );

END pkg_prestamos;
/

CREATE OR REPLACE PACKAGE BODY pkg_prestamos AS

    FUNCTION f_cuota_mensual (
        p_monto        IN NUMBER,
        p_tasa_mensual IN NUMBER,
        p_plazo        IN NUMBER
    ) RETURN NUMBER IS
    BEGIN
        IF p_plazo IS NULL OR p_plazo <= 0 THEN
            RAISE_APPLICATION_ERROR(-20002, 'El plazo debe ser mayor a cero');
        END IF;

        IF p_tasa_mensual = 0 THEN
            RETURN ROUND(p_monto / p_plazo, 2);
        END IF;

        RETURN ROUND(p_monto * p_tasa_mensual / (1 - POWER(1 + p_tasa_mensual, -p_plazo)), 2);
    END f_cuota_mensual;


    PROCEDURE p_generar_amortizacion (
        p_prestamo_id     IN  NUMBER,
        p_total_intereses OUT NUMBER
    ) IS
        v_monto   prestamo.monto%TYPE;
        v_tasa    prestamo.tasa_mensual%TYPE;
        v_plazo   prestamo.plazo_meses%TYPE;
        v_fecha   prestamo.fecha_desembolso%TYPE;
        v_cuota   NUMBER;
        v_saldo   NUMBER;
        v_interes NUMBER;
        v_capital NUMBER;
    BEGIN
        SELECT monto, tasa_mensual, plazo_meses, fecha_desembolso
          INTO v_monto, v_tasa, v_plazo, v_fecha
          FROM prestamo
         WHERE id = p_prestamo_id
           FOR UPDATE;

        DELETE FROM cuota WHERE prestamo_id = p_prestamo_id;

        v_cuota := f_cuota_mensual(v_monto, v_tasa, v_plazo);
        v_saldo := v_monto;
        p_total_intereses := 0;

        FOR i IN 1 .. v_plazo LOOP
            v_interes := ROUND(v_saldo * v_tasa, 2);

            -- La última cuota absorbe el redondeo para dejar el saldo exactamente en cero
            IF i = v_plazo THEN
                v_capital := v_saldo;
            ELSE
                v_capital := v_cuota - v_interes;
            END IF;

            v_saldo := v_saldo - v_capital;

            INSERT INTO cuota (prestamo_id, numero, fecha_vencimiento,
                               valor_cuota, abono_capital, interes, saldo)
            VALUES (p_prestamo_id, i, ADD_MONTHS(v_fecha, i),
                    v_capital + v_interes, v_capital, v_interes, v_saldo);

            p_total_intereses := p_total_intereses + v_interes;
        END LOOP;

        UPDATE prestamo
           SET cuota_mensual   = v_cuota,
               total_intereses = p_total_intereses,
               estado          = 'ACTIVO'
         WHERE id = p_prestamo_id;

    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20001, 'No existe el préstamo ' || p_prestamo_id);
    END p_generar_amortizacion;

END pkg_prestamos;
/
