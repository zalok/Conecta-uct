export const mockCuotasOView = `
<div class="card mt-3">
        <h5 class="card-header" style="color:black;">Cuotas</h5>
        <table class="table" id="table_cuotas">
            <thead>
            <tr>
                <th scope="col" style="display:none;">ID</th>
                <th scope="col">Sel.</th>
                <th scope="col">Carrera</th>
                <th scope="col">Fecha vencimiento</th>
                <th scope="col">Año</th>
                <th scope="col">Cuota</th>
                <th scope="col">Monto cuota</th>
                <th scope="col">Monto cobrar</th>
                <th scope="col">Interés</th>
                <th scope="col">Multa</th>
                <th scope="col">Gastos</th>
                <th scope="col">Pagos</th>
                <th scope="col">Saldo</th>
                <th scope="col">Sel. Monto</th>
            </tr>
            </thead>
            <tbody>
                                    <tr>
                        <td name="id_deuda" style="display:none;">2522897</td>
                        <td> <input type="checkbox" id="check_2522897" onclick="setTotal({sTipo: 'check', sDeuda: 'cuota', id: 2522897, saldo: 120347.0000 })"></td>
                        <td>INGENIERÍA CIVIL EN INFORMÁTICA</td>
                        <td>07/07/2026          </td>
                        <td>2026</td>
                        <td>5</td>
                        <td>564.400</td>
                        <td>120.347</td>
                        <td>0,00</td>
                        <td>0</td>
                        <td>0</td>
                        <td>0</td>
                        <td class="table-warning">120.347</td>
                        <td><input class="total_saldo" id="cuota_2522897" style="text-align: right" onblur = "setTotal({sTipo: 'number', sDeuda: 'cuota', id: 2522897, saldo: 120347.0000 })"></td>
                    </tr>
                                    <tr>
                        <td name="id_deuda" style="display:none;">2522898</td>
                        <td> <input type="checkbox" id="check_2522898" onclick="setTotal({sTipo: 'check', sDeuda: 'cuota', id: 2522898, saldo: 120347.0000 })"></td>
                        <td>INGENIERÍA CIVIL EN INFORMÁTICA</td>
                        <td>05/08/2026          </td>
                        <td>2026</td>
                        <td>6</td>
                        <td>564.400</td>
                        <td>120.347</td>
                        <td>0,00</td>
                        <td>0</td>
                        <td>0</td>
                        <td>0</td>
                        <td class="table-warning">120.347</td>
                        <td><input class="total_saldo" id="cuota_2522898" style="text-align: right" onblur = "setTotal({sTipo: 'number', sDeuda: 'cuota', id: 2522898, saldo: 120347.0000 })"></td>
                    </tr>
                                    <tr>
                        <td name="id_deuda" style="display:none;">2522899</td>
                        <td> <input type="checkbox" id="check_2522899" onclick="setTotal({sTipo: 'check', sDeuda: 'cuota', id: 2522899, saldo: 120347.0000 })"></td>
                        <td>INGENIERÍA CIVIL EN INFORMÁTICA</td>
                        <td>05/09/2026          </td>
                        <td>2026</td>
                        <td>7</td>
                        <td>564.400</td>
                        <td>120.347</td>
                        <td>0,00</td>
                        <td>0</td>
                        <td>0</td>
                        <td>0</td>
                        <td class="table-warning">120.347</td>
                        <td><input class="total_saldo" id="cuota_2522899" style="text-align: right" onblur = "setTotal({sTipo: 'number', sDeuda: 'cuota', id: 2522899, saldo: 120347.0000 })"></td>
                    </tr>
                                    <tr>
                        <td name="id_deuda" style="display:none;">2522900</td>
                        <td> <input type="checkbox" id="check_2522900" onclick="setTotal({sTipo: 'check', sDeuda: 'cuota', id: 2522900, saldo: 120347.0000 })"></td>
                        <td>INGENIERÍA CIVIL EN INFORMÁTICA</td>
                        <td>06/10/2026          </td>
                        <td>2026</td>
                        <td>8</td>
                        <td>564.400</td>
                        <td>120.347</td>
                        <td>0,00</td>
                        <td>0</td>
                        <td>0</td>
                        <td>0</td>
                        <td class="table-warning">120.347</td>
                        <td><input class="total_saldo" id="cuota_2522900" style="text-align: right" onblur = "setTotal({sTipo: 'number', sDeuda: 'cuota', id: 2522900, saldo: 120347.0000 })"></td>
                    </tr>
                                    <tr>
                        <td name="id_deuda" style="display:none;">2522901</td>
                        <td> <input type="checkbox" id="check_2522901" onclick="setTotal({sTipo: 'check', sDeuda: 'cuota', id: 2522901, saldo: 120347.0000 })"></td>
                        <td>INGENIERÍA CIVIL EN INFORMÁTICA</td>
                        <td>05/11/2026          </td>
                        <td>2026</td>
                        <td>9</td>
                        <td>564.400</td>
                        <td>120.347</td>
                        <td>0,00</td>
                        <td>0</td>
                        <td>0</td>
                        <td>0</td>
                        <td class="table-warning">120.347</td>
                        <td><input class="total_saldo" id="cuota_2522901" style="text-align: right" onblur = "setTotal({sTipo: 'number', sDeuda: 'cuota', id: 2522901, saldo: 120347.0000 })"></td>
                    </tr>
                                    <tr>
                        <td name="id_deuda" style="display:none;">2522902</td>
                        <td> <input type="checkbox" id="check_2522902" onclick="setTotal({sTipo: 'check', sDeuda: 'cuota', id: 2522902, saldo: 120341.0000 })"></td>
                        <td>INGENIERÍA CIVIL EN INFORMÁTICA</td>
                        <td>05/12/2026          </td>
                        <td>2026</td>
                        <td>10</td>
                        <td>564.400</td>
                        <td>120.341</td>
                        <td>0,00</td>
                        <td>0</td>
                        <td>0</td>
                        <td>0</td>
                        <td class="table-warning">120.341</td>
                        <td><input class="total_saldo" id="cuota_2522902" style="text-align: right" onblur = "setTotal({sTipo: 'number', sDeuda: 'cuota', id: 2522902, saldo: 120341.0000 })"></td>
                    </tr>
                            </tbody>
        </table>
    </div>
`;
