$(function () {
	createPager($('#newsPaging'), fnGetUrl);
});

var fnGetUrl = function (type, value) {
	var url = "./list.html?";
	var query = "";

	var urls = window.location.href.split('?');
	var queryString = urls.length < 2 ? "" : urls[1].split('#')[0];

	if (queryString)
		queryString = "&" + queryString;

	var temp = queryString.split('&');

	for (var i = 0; i < temp.length; i++) {
		if (temp[i].length > 0 && temp[i].indexOf(type) != 0)
			query += temp[i] + '&';
	}

	url = url + query + type + "=" + escape(value);
	return url;
}