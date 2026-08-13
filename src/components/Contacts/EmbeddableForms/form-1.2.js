/* eslint-disable */
/*! BrandBot | (c) */ (function ($) {
  $.get(
    'https://microservices.brndbot.net/embed/fields?uuid=' +
      $('#bb_uuid').val(),
    function (r) {
      if (!r | !r.hasOwnProperty('fields')) {
        return;
      }
      var fs = r.fields;
      for (f in fs) {
        if (f.indexOf('custom') > -1) {
          var el = '<div class="form-group">';
          el += '<label for="' + f + '">' + fs[f].label + '</label>';
          if (fs[f].type === 'dropdown') {
            el += '<select id="' + f + '" class="form-control">';
            var options = fs[f].options;
            for (o in options) {
              el +=
                '<option value="' +
                options[o].label +
                '">' +
                options[o].label +
                '</option>';
            }
            el += '</select>';
          }
          if (fs[f].type === 'multi') {
            var options = fs[f].options;
            for (o in options) {
              el += '<div><label>';
              el +=
                '<input type="checkbox" id="' +
                f +
                '" value="' +
                options[o].label +
                '" /> ' +
                options[o].label;
              el += '</label></div>';
            }
          }
          $('#bb_form .form-group:last').before(el);
          el += '</div>';
        }
      }
    }
  );
  $('form#bb_form_inner').on('submit', function (e) {
    e.stopPropagation();
    e.preventDefault();
    $('#alert').hide().html('').removeClass('success').removeClass('error');
    $('#invalid-feedback').remove();
    $('#bb_submit').attr('disabled', true);
    if (
      !$('#bb_uuid') ||
      $('#bb_uuid').val().length !== 36 ||
      !$('#bb_email') ||
      !$('#bb_email').val()
    ) {
      return;
    }
    var payload = {
      uuid: $('#bb_uuid').val(),
      first_name: $('#bb_first_name').val(),
      last_name: $('#bb_last_name').val(),
      email: $('#bb_email').val(),
      phone: $('#bb_phone').val(),
    };
    var inputs = $('#bb_form :input');
    for (i in inputs) {
      if (inputs[i].id && inputs[i].id.indexOf('custom') > -1) {
        if ($(inputs[i]).is(':checkbox')) {
          if ($(inputs[i]).is(':checked')) {
            payload[inputs[i].id] = $(inputs[i]).val();
          }
        } else {
          payload[inputs[i].id] = $(inputs[i]).val();
        }
      }
    }
    $.ajax({
      type: 'POST',
      url: $(this).attr('action'),
      data: JSON.stringify(payload),
      contentType: 'application/json',
      success: function (response) {
        $('#bb_submit').attr('disabled', false);
        $('#alert').addClass('success');
        $('#alert').html(response.message);
        $('#alert').show();
      },
      error: function (err) {
        $('#bb_submit').attr('disabled', false);
        if (!err.responseJSON) {
          return;
        }
        var response = err.responseJSON;
        if (
          response.hasOwnProperty('message') &&
          response.hasOwnProperty('field')
        ) {
          $(
            '<div id="invalid-feedback" class="invalid-feedback">' +
              response.message +
              '</div>'
          ).insertAfter('input#bb_' + response.field);
        }
        if (response.hasOwnProperty('message')) {
          $('#alert').addClass('error');
          $('#alert').html(response.message);
          $('#alert').show();
        }
      },
    });
    return false;
  });
})(jQuery);
