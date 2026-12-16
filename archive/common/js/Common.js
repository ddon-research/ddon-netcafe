function fnGetRootURL()
{
	var url = eval("rootURL");
	
	if(url == undefined)
		url = "";
	
	return url;
}


function fnSearch(area, keyword, type) {
	if(area == undefined)
	{
		var selObj = document.getElementById("selArea");
		
		if(selObj == undefined)
			area = "";
		else
			area = selObj.value;
	}
	
	if(keyword == undefined)
	{
		var txtObj = document.getElementById("txtKeyword");
		
		if(txtObj == undefined)
			keyword = "";
		else
			keyword = txtObj.value;
	}

	if (type == undefined) {
		selType = $('[class="selType"]:checked').map(function () {
			return $(this).val();
		}).get().join(',');

		if (selType == undefined)
			type = "";
		else
			type = selType;
	}

	var url = fnGetRootURL() + "/shop/list.html?ac=" + area + "&sk=" + escape(keyword) + "&ty=" + type + "#shoplist";
	location.href = url;
}

function fnEventSearch(area, isOpen)
{
	if(area == undefined)
	{
		var selObj = document.getElementById("selArea");
		area = (selObj == undefined ? "" : selObj.value);
	}
	
	if(isOpen == undefined)
	{
		var chkObj = document.getElementById("chkIsOpen");
		isOpen = ((chkObj != undefined && chkObj.checked) ? 1 : 0);
	}
	
	var url = fnGetRootURL() + "/event/list.html?ac=" + area + "&open=" + isOpen;
	location.href = url;
}


var createPager = (function (obj, urlFn) {
	//obj.find('#spnTotalCount').text(searchInfo.TotalCount.toString());

	var pageLink = '', pViewCount = 10, pageCount = 1, curPage = 1;
	var pageUrl = "";

	try {
		pageCount = parseInt(obj.attr('pageCount')); //Math.floor((searchInfo.TotalCount - 1) / searchInfo.LimitCount) + 1;
		curPage = parseInt(obj.attr('curPage'));
	}
	catch (e) { }

	//pageCount = (pageCount < 1 ? 1 : pageCount);



	//        <li><a href="/notice/list.html?no=1" class="current">1</a></li>
	//        <li><a href="/notice/list.html?no=2" >2</a></li>


	var startPage = Math.floor((curPage - 1) / pViewCount) * pViewCount + 1;
	var endPage = startPage + pViewCount - 1;
	endPage = (endPage > pageCount ? pageCount : endPage);

	if (curPage > 1)
		pageLink += '<li><a href="' + fnGetUrl('no', curPage - 1) + '">前のページ</a></li>';

	for (var i = startPage; i <= endPage; i++) {
//		if 
//			pageLink += "<li><strong>" + i + "</strong></li>";
//		else
		pageLink += '<li><a href="' + urlFn('no', i) + '" ' + ((i == curPage) ? ' class="current"' : '') + '>' + i + '</a></li>';
	}

	if (curPage < pageCount)
		pageLink += '<li><a href="' + urlFn('no', curPage + 1) + '">次のページ</a></li>';

	var html = $(['<ul>'
					, pageLink
					, '</ul>'
				].join(''));

	//      <ul>
	//<!--        <li id="newsPagingBtnPrev"> <span>前の10ページ</span> </li>
	//        <li id="newsPagingBtnPrev2"> <span>前のページ</span> </li>
	//        <li><a href="/notice/list.html?no=1" class="current">1</a></li>

	obj.append(html); //find('.pagerBox').
});