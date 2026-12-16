function fnCheckForm() {
//	document.form1.formMode.value = "confirm";
	//	document.form1.submit();

	var list = new Array(
			new Array("txtEMail", true, /^\w+([\.]?[\w\-\+]+)*@\w+([\-\.]\w+)*\.\w+([\-\.]\w+)*$/),
			new Array("txtShopName", false, ''),
			new Array("radCategory", true, ''),
			new Array("txtSubject", true, ''),
			new Array("txtQuestion", true, '')
		);

	if (!fnCheck(list))
		return false;

	return fnSendForm("confirm");
}

var fnSendForm = function (mode) {
	$('#formMode').val(mode);
	$("#form1").submit();

	return false;
	//	document.form1.formMode.value = "send";
	//	document.form1.submit();
}


function fnCheck(list) {
	var formObj = document.forms;

	var message = "";
	var focusObj;

	for (var i = 0; i < list.length; i++) {
		var isChecked = true;
		var objValue = "";
		var objMsg = "";
		var tObj = document.forms["form1"].elements[list[i][0]];

		if (tObj == undefined)
			continue;

		try {
			document.getElementById(list[i][0] + 'Span').style.display = "none";
			//document.getElementById('spn' + list[i][2]).style.display="none";
		} catch (e) { }

		if (tObj.type == "text" || tObj.type == "textarea") {
			objValue = tObj.value;
			objMsg = "・" + tObj.title + "を入力してください。"
		}
		else if (tObj.type == "select-one") {
			objValue = tObj.value;
			objMsg = "・" + tObj.title + "を選択してください。"
		}
		else if (tObj.type == undefined && tObj.length > 0 && (tObj[0].type == "radio" || tObj[0].type == "checkbox")) {
			for (var j = 0; j < tObj.length; j++) {
				if (tObj[j].checked) {
					objValue = tObj[j].value;
					break;
				}
			}

			objMsg = "・" + tObj[0].title + "を選択してください。"
		}

		if (objValue == "" && list[i][1]) {
			focusObj = (focusObj == undefined ? tObj : focusObj);
			try {
				document.getElementById(list[i][0] + 'Span').style.display = "";
			} catch (e) { }

			message += objMsg + "\n";
			isChecked = false;
		}

		if (objValue != "" && list[i][2] != "") //pIndex < patternIndex.length && patternIndex[pIndex] == i)
		{
			if (isChecked && !list[i][2].test(tObj.value)) {
				focusObj = (focusObj == undefined ? tObj : focusObj);
				try {
					document.getElementById(list[i][0] + 'Span').style.display = "";
				} catch (e) { }

				message += "・" + tObj.title + "の形式が正しくありません。\n";
				isChecked = false;
			}
		}

		var hdnObj = document.getElementById(list[i][0] + "Check");
		if (hdnObj != undefined) {
			try {
				document.getElementById(list[i][0] + "CheckSpan").style.display = "none";
			} catch (e) { }

			if (isChecked && tObj.value != hdnObj.value) {
				focusObj = (focusObj == undefined ? tObj : focusObj);
				try {
					document.getElementById(list[i][0] + "CheckSpan").style.display = "";
				} catch (e) { }

				message += "・" + tObj.title + "の重複チェックを行ってください。\n";
				isChecked = false;
			}
		}
	}

	if (message != "") {
		alert(message);
		try { focusObj.focus(); } catch (e) { }
		return false;
	}

	return true;
}


$(function () {
	if (pageID == "inquiry") {
		if ($("#formMode").val() == "confirm") {
			$(".form").css("display", "none");
			$(".confirm").css("display", "");
		}
		else {
			$(".confirm").css("display", "none");
			$(".form").css("display", "");
		}
	}

});