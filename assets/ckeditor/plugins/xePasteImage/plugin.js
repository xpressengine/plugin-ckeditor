CKEDITOR.plugins.add('xePasteImage', {
  init: function (editor) {
    var $ = window.jQuery
    var XE = window.XE
    var pending = 0
    var form = null
    var editable = null

    function blockSubmit (event) {
      event.preventDefault()
      event.stopImmediatePropagation()
      XE.toast('warning', XE.Lang.trans('ckeditor::uploadingFile', { progressTag: '…' }))
    }

    function releaseForm () {
      if (!form) return
      form.removeEventListener('submit', blockSubmit, true)
      $(form).off('submit', blockSubmit)
      form = null
    }

    function upload (file, dropRange) {
      var ext = isImage(file) ? file.type.split('/')[1].toLowerCase() : file.name.split('.').pop().toLowerCase()
      var config = editor.config
      var allowed = config.extensions.some(function (value) {
        return value === '*' || value.toLowerCase() === ext || (ext === 'jpeg' && value.toLowerCase() === 'jpg')
      })
      if (!allowed) {
        XE.toast('warning', XE.Lang.trans('ckeditor::msgAvailableUploadingFiles', {
          extensions: config.extensions.join(', '), uploadFileName: file.name || ext
        }))
        return
      }

      var $uploader = $(editor.container.$).next('.file-attach-group')
      var current = XE.Utils.sizeFormatToBytes($uploader.find('.currentFilesSize').text()) || 0
      if (file.size > config.fileMaxSize * 1024 * 1024) {
        XE.toast('warning', '업로드 가능한 파일 사이즈가 초과되었습니다.')
        return
      }
      if (current + file.size > config.attachMaxSize * 1024 * 1024) {
        XE.toast('warning', '최대 업로드 가능한 크기를 초과하였습니다.')
        return
      }

      var data = new FormData()
      data.append('file', file, file.name || 'image_' + Date.now() + '.' + ext)
      if (!form) {
        form = editor.element.$.form
        if (form) {
          // Comment uses jQuery-triggered submits; Board also submits native forms.
          form.addEventListener('submit', blockSubmit, true)
          $(form).on('submit', blockSubmit)
        }
      }
      pending++
      XE.ajax({
        url: config.fileUpload.upload_url,
        type: 'POST',
        processData: false,
        contentType: false,
        data: data,
        success: function (response) {
          if (editor.status === 'destroyed' || !editor.element.$.isConnected) return
          if (dropRange && editable && editable.contains(dropRange.startContainer)) {
            var range = editor.createRange()
            range.setStart(new CKEDITOR.dom.node(dropRange.startContainer), dropRange.startOffset)
            range.collapse(true)
            editor.focus()
            editor.getSelection().selectRanges([range])
          }
          $uploader.trigger('done.upload.editor', {
            file: response.media || response.file,
            form: $(form),
            target: $uploader
          })
          editor.updateElement()
        },
        complete: function () {
          if (--pending === 0) releaseForm()
        }
      })
    }

    function isImage (file) {
      return file && /^image\/(png|gif|jpe?g)$/i.test(file.type)
    }

    // CKEditor's paste notification is deferred. Start before the form can submit.
    function pasteFiles (event) {
      var files = event.clipboardData && event.clipboardData.files
      if (!editor.config.perms.upload || editor.readOnly || !files || !files.length || !isImage(files[0])) return
      event.preventDefault()
      event.stopImmediatePropagation()
      for (var i = 0; i < files.length; i++) {
        if (isImage(files[i])) upload(files[i])
      }
    }

    function dropFiles (event) {
      var files = event.dataTransfer && event.dataTransfer.files
      if (!editor.config.perms.upload || editor.readOnly || !files || !files.length) return
      event.preventDefault()
      event.stopImmediatePropagation()
      var doc = editable.ownerDocument
      var range = doc.caretRangeFromPoint && doc.caretRangeFromPoint(event.clientX, event.clientY)
      if (!range || !editable.contains(range.startContainer)) {
        // Firefox reports the drop point on the native event.
        var node = event.rangeParent
        var offset = event.rangeOffset
        if (!node && doc.caretPositionFromPoint) {
          var caret = doc.caretPositionFromPoint(event.clientX, event.clientY)
          if (caret) {
            node = caret.offsetNode
            offset = caret.offset
          }
        }
        range = doc.createRange()
        if (node && editable.contains(node)) {
          range.setStart(node, offset)
          range.collapse(true)
        } else {
          range.selectNodeContents(editable)
          range.collapse(false)
        }
      }
      for (var i = 0; i < files.length; i++) upload(files[i], range)
    }

    editor.on('contentDom', function () {
      editable = editor.editable().$
      editable.addEventListener('paste', pasteFiles, true)
      editable.addEventListener('drop', dropFiles, true)
    })
    editor.on('contentDomUnload', function () {
      if (editable) {
        editable.removeEventListener('paste', pasteFiles, true)
        editable.removeEventListener('drop', dropFiles, true)
      }
      editable = null
    })
    editor.on('destroy', releaseForm)

    editor.on('paste', function (event) {
      if (!editor.config.perms.upload || editor.readOnly) return
      var transfer = event.data.dataTransfer
      var file = transfer && transfer.getFile(0)
      if (isImage(file)) {
        event.cancel()
        upload(file)
        return
      }

      // Accept a wrapped image, but leave mixed content to CKEditor's normal paste.
      var html = event.data.dataValue
      if (!html || !/data:image\//i.test(html)) return
      var image = null
      var mixed = false
      CKEDITOR.htmlParser.fragment.fromHtml(html).forEach(function (node) {
        if (node.type === CKEDITOR.NODE_TEXT && node.value.trim()) mixed = true
        if (node.type !== CKEDITOR.NODE_ELEMENT) return
        if (node.name === 'img' && !image) {
          image = node
        } else if (!/^(p|div|span|figure|a|br)$/.test(node.name)) {
          mixed = true
        }
      })
      if (!image || mixed) return
      var match = /^data:(image\/(?:png|gif|jpe?g));base64,([a-z0-9+/]+={0,2})$/i.exec(image.attributes.src)
      if (!match) return
      var bytes
      try {
        bytes = window.atob(match[2])
      } catch (error) {
        if (error.name === 'InvalidCharacterError') return
        throw error
      }
      var buffer = new Uint8Array(bytes.length)
      for (var i = 0; i < bytes.length; i++) buffer[i] = bytes.charCodeAt(i)
      event.cancel()
      upload(new Blob([buffer], { type: match[1] }))
    })
  }
})
