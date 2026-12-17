$(function () {
  const FEE = 0.05; // dispatch fee: 5% per load
  const loadModal = new bootstrap.Modal('#loadModal');
  const deleteModal = new bootstrap.Modal('#deleteModal');
  const viewModal = new bootstrap.Modal('#viewModal');
  const toast = new bootstrap.Toast('#toast');
  let deleteId = null;

  const fields = {
    load_no: 'Load No', carrier_name: 'Carrier', driver_phone: 'Driver Phone',
    equipment: 'Equipment', origin: 'Origin', destination: 'Destination',
    pickup_date: 'Pickup Date', rate: 'Rate', miles: 'Miles', status: 'Status'
  };
  const colors = { 'Booked': 'primary', 'In Transit': 'warning',
                   'Delivered': 'success', 'Cancelled': 'secondary' };
  const money = n => '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const text = DataTable.render.text(); // stops saved text from running as HTML

  // Stop exported cells from being read as spreadsheet formulas
  const exportOptions = {
    columns: ':not(:last-child)',
    orthogonal: 'export',
    format: { body: d => /^[=+\-@]/.test(String(d)) ? "'" + d : d }
  };

  const columns = Object.keys(fields).map(name => {
    if (name === 'rate') {
      return { data: name, render: (d, type) => type === 'display' ? money(d) : d };
    }
    if (name === 'status') {
      return { data: name, render: (d, type) => type === 'display'
        ? '<span class="badge text-bg-' + colors[d] + '">' + d + '</span>' : d };
    }
    return { data: name, render: text };
  });

  columns.push({
    data: null, orderable: false, searchable: false,
    defaultContent:
      '<button type="button" class="btn btn-sm btn-outline-info btn-view me-1">View</button>' +
      '<button type="button" class="btn btn-sm btn-outline-warning btn-edit me-1">Edit</button>' +
      '<button type="button" class="btn btn-sm btn-outline-danger btn-delete">Delete</button>'
  });

  // READ
  const table = $('#loadTable').DataTable({
    ajax: '/api/loads?action=read',
    order: [],
    columns: columns,
    // Line up the table controls with Bootstrap classes, so no extra CSS is needed
    initComplete: function () {
      $('.dt-search').addClass('d-flex align-items-center justify-content-md-end gap-2');
      $('.dt-search input, .dt-length select').addClass('w-auto');
      $('.dt-length').addClass('d-flex align-items-center gap-2 me-3');
      $('.dt-length label').addClass('text-nowrap');
    },
    layout: {
      topStart: { buttons: [
        { extend: 'csv', text: 'Export CSV', exportOptions },
        { extend: 'print', text: 'Print', exportOptions }
      ] },
      topEnd: 'search',
      bottomStart: ['pageLength', 'info'],
      bottomEnd: 'paging'
    }
  });

  // Summary cards follow the search and status filter; cancelled loads earn nothing
  table.on('draw', function () {
    const rows = table.rows({ search: 'applied' }).data().toArray();
    const earning = rows.filter(r => r.status !== 'Cancelled');
    const gross = earning.reduce((sum, r) => sum + Number(r.rate), 0);
    const miles = earning.reduce((sum, r) => sum + Number(r.miles), 0);
    $('#statLoads').text(rows.length);
    $('#statGross').text(money(gross));
    $('#statFee').text(money(gross * FEE));
    $('#statRpm').text(miles ? '$' + (gross / miles).toFixed(2) : '$0.00');
  });

  $('#statusFilter').on('click', 'button', function () {
    $(this).addClass('active').siblings().removeClass('active');
    const status = $(this).data('status');
    table.column(9).search(status ? '^' + status + '$' : '', true, false).draw();
  });

  $('#btnTheme').on('click', function () {
    const dark = $('html').attr('data-bs-theme') !== 'dark';
    $('html').attr('data-bs-theme', dark ? 'dark' : 'light');
    $(this).text(dark ? 'Light mode' : 'Dark mode');
  });

  function notify(message, type) {
    $('#toast').removeClass('text-bg-success text-bg-danger').addClass('text-bg-' + type);
    $('#toastText').text(message);
    toast.show();
  }

  function errorText(xhr) {
    return (xhr.responseJSON && xhr.responseJSON.message) || 'Could not reach the server';
  }

  const rowOf = button => table.row($(button).closest('tr')).data();

  $('#loadTable').on('click', '.btn-view', function () {
    const row = rowOf(this);
    const list = $('#viewList').empty();
    const add = (label, value) => list.append(
      $('<dt class="col-5"></dt>').text(label),
      $('<dd class="col-7"></dd>').text(value));
    Object.entries(fields).forEach(([name, label]) =>
      add(label, name === 'rate' ? money(row[name]) : row[name]));
    add('Rate / Mile', '$' + (row.rate / row.miles).toFixed(2));
    add('Dispatch Fee', money(row.status === 'Cancelled' ? 0 : row.rate * FEE));
    viewModal.show();
  });

  $('#btnAdd').on('click', function () {
    $('#loadForm')[0].reset();
    $('#id').val('');
    $('#formError').addClass('d-none');
    $('#modalTitle').text('Book Load');
    loadModal.show();
  });

  $('#loadTable').on('click', '.btn-edit', function () {
    const row = rowOf(this);
    $('#formError').addClass('d-none');
    $('#id').val(row.id);
    Object.keys(fields).forEach(name => $('#' + name).val(row[name]));
    $('#modalTitle').text('Edit Load');
    loadModal.show();
  });

  // CREATE and UPDATE
  $('#loadForm').on('submit', function (e) {
    e.preventDefault();
    const action = $('#id').val() ? 'update' : 'create';
    $('#btnSave').prop('disabled', true);
    $.post('/api/loads?action=' + action, $(this).serialize())
      .done(res => {
        loadModal.hide();
        notify(res.message, 'success');
        table.ajax.reload(null, false);
      })
      .fail(xhr => $('#formError').text(errorText(xhr)).removeClass('d-none'))
      .always(() => $('#btnSave').prop('disabled', false));
  });

  // DELETE
  $('#loadTable').on('click', '.btn-delete', function () {
    const row = rowOf(this);
    deleteId = row.id;
    $('#deleteName').text('load ' + row.load_no);
    deleteModal.show();
  });

  $('#btnConfirmDelete').on('click', function () {
    $.post('/api/loads?action=delete', { id: deleteId })
      .done(res => {
        notify(res.message, 'success');
        table.ajax.reload(null, false);
      })
      .fail(xhr => notify(errorText(xhr), 'danger'))
      .always(() => deleteModal.hide());
  });
});
